import { GoogleGenAI } from '@google/genai';
import db from '../db/database.js';
import { GEMINI_MODEL } from '../config/hazopConfig.js';

const SYSTEM_PROMPT =
  'You are a process safety engineer assisting in a HAZOP study. Given a process node and a deviation, suggest realistic causes, consequences, existing or typical safeguards, and recommendations. Be specific to the equipment, chemicals and operating conditions given. Do not invent equipment that is not mentioned as an existing safeguard; if suggesting safeguards that are typical for this equipment, say so. Keep each item to one short sentence. Respond ONLY with valid JSON.';

function parseAndValidateSuggestions(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('Empty response from AI model.');
  }

  // Strip markdown code fences if present
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const parsed = JSON.parse(cleaned);
  const requiredKeys = ['causes', 'consequences', 'safeguards', 'recommendations'];

  for (const key of requiredKeys) {
    if (!Array.isArray(parsed[key]) || parsed[key].length === 0) {
      throw new Error(`Missing or empty "${key}" array in AI response.`);
    }
    parsed[key] = parsed[key]
      .map((item) => String(item).trim())
      .filter(Boolean);
    if (parsed[key].length === 0) {
      throw new Error(`"${key}" array contained no valid text items.`);
    }
  }

  return {
    causes: parsed.causes,
    consequences: parsed.consequences,
    safeguards: parsed.safeguards,
    recommendations: parsed.recommendations,
  };
}

export async function suggestHazardContent(req, res) {
  const { nodeId, deviationId } = req.body;

  if (!nodeId || !deviationId) {
    return res.status(400).json({ error: 'Both nodeId and deviationId are required.' });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({
      error: 'GEMINI_API_KEY is not configured in server/.env.',
    });
  }

  const node = db.prepare('SELECT * FROM nodes WHERE id = ?').get(Number(nodeId));
  if (!node) {
    return res.status(404).json({ error: 'Process node not found.' });
  }

  const deviation = db
    .prepare('SELECT * FROM deviations WHERE id = ? AND node_id = ?')
    .get(Number(deviationId), Number(nodeId));
  if (!deviation) {
    return res.status(404).json({ error: 'Deviation not found for this node.' });
  }

  const userPrompt = `Analyze the following HAZOP node and process deviation:

Node Name: ${node.name}
Equipment Type: ${node.equipment_type}
Design Intent: ${node.design_intent}
Operating Conditions & Chemicals Handled: ${node.operating_conditions || 'Not specified'}
Existing Equipment / Notes: ${node.notes || 'None specified'}

Deviation Parameter: ${deviation.parameter}
Guide Word: ${deviation.guide_word}
Deviation Description: ${deviation.description}

Return ONLY a valid JSON object with this exact structure (3 to 5 short one-sentence items per array):
{
  "causes": ["..."],
  "consequences": ["..."],
  "safeguards": ["..."],
  "recommendations": ["..."]
}`;

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  let lastError = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: userPrompt,
        config: {
          systemInstruction: SYSTEM_PROMPT,
          temperature: 0.3,
          responseMimeType: 'application/json',
        },
      });

      const validated = parseAndValidateSuggestions(response.text);
      return res.json({
        suggestions: validated,
        model: GEMINI_MODEL,
      });
    } catch (err) {
      lastError = err;
    }
  }

  return res.status(502).json({
    error: `AI suggestion failed after retry: ${lastError?.message || 'Malformed model output.'}`,
  });
}