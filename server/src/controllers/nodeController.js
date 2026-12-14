import db from '../db/database.js';
import { EQUIPMENT_TYPES } from '../config/hazopConfig.js';

export function getNodeById(req, res) {
  try {
    const nodeId = Number(req.params.id);
    const node = db.prepare('SELECT * FROM nodes WHERE id = ?').get(nodeId);

    if (!node) {
      return res.status(404).json({ error: 'Process node not found.' });
    }

    const study = db.prepare('SELECT id, title, facility_name FROM studies WHERE id = ?').get(node.study_id);
    const rawDeviations = db.prepare('SELECT * FROM deviations WHERE node_id = ? ORDER BY id ASC').all(nodeId);

    const deviations = rawDeviations.map((d) => ({
      ...d,
      causes: JSON.parse(d.causes || '[]'),
      consequences: JSON.parse(d.consequences || '[]'),
      safeguards: JSON.parse(d.safeguards || '[]'),
      recommendations: JSON.parse(d.recommendations || '[]'),
    }));

    res.json({
      ...node,
      study,
      deviations,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load process node.' });
  }
}

export function createNode(req, res) {
  try {
    const studyId = Number(req.params.studyId);
    const study = db.prepare('SELECT id FROM studies WHERE id = ?').get(studyId);
    if (!study) {
      return res.status(404).json({ error: 'Parent study not found.' });
    }

    const { name, equipment_type, design_intent, operating_conditions, notes } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Node name is required.' });
    }
    if (!equipment_type || !EQUIPMENT_TYPES.includes(equipment_type)) {
      return res.status(400).json({ error: 'Please select a valid equipment type.' });
    }
    if (!design_intent || !design_intent.trim()) {
      return res.status(400).json({ error: 'Design intent is required.' });
    }

    const result = db.prepare(`
      INSERT INTO nodes (study_id, name, equipment_type, design_intent, operating_conditions, notes)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      studyId,
      name.trim(),
      equipment_type,
      design_intent.trim(),
      (operating_conditions || '').trim(),
      (notes || '').trim()
    );

    const created = db.prepare('SELECT * FROM nodes WHERE id = ?').get(Number(result.lastInsertRowid));
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create process node.' });
  }
}

export function updateNode(req, res) {
  try {
    const nodeId = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM nodes WHERE id = ?').get(nodeId);
    if (!existing) {
      return res.status(404).json({ error: 'Process node not found.' });
    }

    const { name, equipment_type, design_intent, operating_conditions, notes } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Node name is required.' });
    }
    if (!equipment_type || !EQUIPMENT_TYPES.includes(equipment_type)) {
      return res.status(400).json({ error: 'Please select a valid equipment type.' });
    }
    if (!design_intent || !design_intent.trim()) {
      return res.status(400).json({ error: 'Design intent is required.' });
    }

    db.prepare(`
      UPDATE nodes
      SET name = ?, equipment_type = ?, design_intent = ?, operating_conditions = ?, notes = ?
      WHERE id = ?
    `).run(
      name.trim(),
      equipment_type,
      design_intent.trim(),
      (operating_conditions || '').trim(),
      (notes || '').trim(),
      nodeId
    );

    const updated = db.prepare('SELECT * FROM nodes WHERE id = ?').get(nodeId);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update process node.' });
  }
}

export function deleteNode(req, res) {
  try {
    const nodeId = Number(req.params.id);
    const existing = db.prepare('SELECT id FROM nodes WHERE id = ?').get(nodeId);
    if (!existing) {
      return res.status(404).json({ error: 'Process node not found.' });
    }

    db.prepare('DELETE FROM nodes WHERE id = ?').run(nodeId);
    res.json({ message: 'Process node and associated deviations deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete process node.' });
  }
}