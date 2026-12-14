import db from '../db/database.js';
import {
  PARAMETER_GUIDE_WORDS,
  VALID_STATUSES,
  calculateRisk,
} from '../config/hazopConfig.js';

function formatDeviation(row) {
  if (!row) return null;
  return {
    ...row,
    causes: JSON.parse(row.causes || '[]'),
    consequences: JSON.parse(row.consequences || '[]'),
    safeguards: JSON.parse(row.safeguards || '[]'),
    recommendations: JSON.parse(row.recommendations || '[]'),
  };
}

export function generateDeviations(req, res) {
  try {
    const nodeId = Number(req.params.nodeId);
    const node = db.prepare('SELECT id FROM nodes WHERE id = ?').get(nodeId);
    if (!node) {
      return res.status(404).json({ error: 'Process node not found.' });
    }

    const { selections } = req.body;
    if (!Array.isArray(selections) || selections.length === 0) {
      return res.status(400).json({ error: 'Select at least one parameter and guide word combination.' });
    }

    const existingRows = db
      .prepare('SELECT parameter, guide_word FROM deviations WHERE node_id = ?')
      .all(nodeId);
    const existingSet = new Set(
      existingRows.map((r) => `${r.parameter}::${r.guide_word}`)
    );

    const insertStmt = db.prepare(`
      INSERT INTO deviations (node_id, parameter, guide_word, description, status)
      VALUES (?, ?, ?, ?, 'pending')
    `);

    let createdCount = 0;
    for (const item of selections) {
      const { parameter, guide_word } = item;
      const validGuideWords = PARAMETER_GUIDE_WORDS[parameter];
      if (!validGuideWords || !validGuideWords.includes(guide_word)) {
        return res.status(400).json({
          error: `Invalid HAZOP combination: ${parameter} - ${guide_word}.`,
        });
      }

      const key = `${parameter}::${guide_word}`;
      if (!existingSet.has(key)) {
        const description = `${guide_word} ${parameter.toLowerCase()}`;
        insertStmt.run(nodeId, parameter, guide_word, description);
        existingSet.add(key);
        createdCount++;
      }
    }

    res.status(201).json({
      message: `${createdCount} deviation(s) generated.`,
      createdCount,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate deviations.' });
  }
}

export function createCustomDeviation(req, res) {
  try {
    const nodeId = Number(req.params.nodeId);
    const node = db.prepare('SELECT id FROM nodes WHERE id = ?').get(nodeId);
    if (!node) {
      return res.status(404).json({ error: 'Process node not found.' });
    }

    const { parameter, guide_word, description } = req.body;
    if (!parameter || !parameter.trim()) {
      return res.status(400).json({ error: 'Process parameter is required.' });
    }
    if (!guide_word || !guide_word.trim()) {
      return res.status(400).json({ error: 'Guide word is required.' });
    }

    const finalDescription =
      description && description.trim()
        ? description.trim()
        : `${guide_word.trim()} ${parameter.trim().toLowerCase()}`;

    const result = db.prepare(`
      INSERT INTO deviations (node_id, parameter, guide_word, description, status)
      VALUES (?, ?, ?, ?, 'pending')
    `).run(nodeId, parameter.trim(), guide_word.trim(), finalDescription);

    const created = db
      .prepare('SELECT * FROM deviations WHERE id = ?')
      .get(Number(result.lastInsertRowid));
    res.status(201).json(formatDeviation(created));
  } catch (err) {
    res.status(500).json({ error: 'Failed to create custom deviation.' });
  }
}

export function getDeviationById(req, res) {
  try {
    const deviationId = Number(req.params.id);
    const deviation = db.prepare('SELECT * FROM deviations WHERE id = ?').get(deviationId);
    if (!deviation) {
      return res.status(404).json({ error: 'Deviation not found.' });
    }

    const node = db.prepare('SELECT * FROM nodes WHERE id = ?').get(deviation.node_id);
    const study = node
      ? db.prepare('SELECT id, title, facility_name FROM studies WHERE id = ?').get(node.study_id)
      : null;

    res.json({
      ...formatDeviation(deviation),
      node,
      study,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load deviation details.' });
  }
}

export function updateDeviation(req, res) {
  try {
    const deviationId = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM deviations WHERE id = ?').get(deviationId);
    if (!existing) {
      return res.status(404).json({ error: 'Deviation not found.' });
    }

    const {
      description,
      causes,
      consequences,
      safeguards,
      recommendations,
      severity,
      likelihood,
      status,
    } = req.body;

    const cleanList = (arr) =>
      Array.isArray(arr)
        ? arr.map((item) => String(item).trim()).filter(Boolean)
        : [];

    const parsedSeverity =
      severity === null || severity === '' || severity === undefined
        ? null
        : Number(severity);
    const parsedLikelihood =
      likelihood === null || likelihood === '' || likelihood === undefined
        ? null
        : Number(likelihood);

    if (
      parsedSeverity !== null &&
      (!Number.isInteger(parsedSeverity) || parsedSeverity < 1 || parsedSeverity > 5)
    ) {
      return res.status(400).json({ error: 'Severity must be an integer between 1 and 5.' });
    }
    if (
      parsedLikelihood !== null &&
      (!Number.isInteger(parsedLikelihood) || parsedLikelihood < 1 || parsedLikelihood > 5)
    ) {
      return res.status(400).json({ error: 'Likelihood must be an integer between 1 and 5.' });
    }

    const nextStatus = status || existing.status;
    if (!VALID_STATUSES.includes(nextStatus)) {
      return res.status(400).json({ error: 'Invalid deviation review status.' });
    }

    const { risk_score, risk_level } = calculateRisk(parsedSeverity, parsedLikelihood);

    db.prepare(`
      UPDATE deviations
      SET
        description = ?,
        causes = ?,
        consequences = ?,
        safeguards = ?,
        recommendations = ?,
        severity = ?,
        likelihood = ?,
        risk_score = ?,
        risk_level = ?,
        status = ?,
        updated_at = datetime('now')
      WHERE id = ?
    `).run(
      description && description.trim() ? description.trim() : existing.description,
      JSON.stringify(cleanList(causes)),
      JSON.stringify(cleanList(consequences)),
      JSON.stringify(cleanList(safeguards)),
      JSON.stringify(cleanList(recommendations)),
      parsedSeverity,
      parsedLikelihood,
      risk_score,
      risk_level,
      nextStatus,
      deviationId
    );

    const updated = db.prepare('SELECT * FROM deviations WHERE id = ?').get(deviationId);
    res.json(formatDeviation(updated));
  } catch (err) {
    res.status(500).json({ error: 'Failed to update deviation.' });
  }
}

export function deleteDeviation(req, res) {
  try {
    const deviationId = Number(req.params.id);
    const existing = db.prepare('SELECT id FROM deviations WHERE id = ?').get(deviationId);
    if (!existing) {
      return res.status(404).json({ error: 'Deviation not found.' });
    }

    db.prepare('DELETE FROM deviations WHERE id = ?').run(deviationId);
    res.json({ message: 'Deviation deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete deviation.' });
  }
}