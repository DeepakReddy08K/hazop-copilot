import db from '../db/database.js';
import { PARAMETER_GUIDE_WORDS, EQUIPMENT_TYPES, RISK_MATRIX_CONFIG, VALID_STATUSES } from '../config/hazopConfig.js';

export function getConfig(req, res) {
  res.json({
    equipmentTypes: EQUIPMENT_TYPES,
    parameterGuideWords: PARAMETER_GUIDE_WORDS,
    riskMatrix: RISK_MATRIX_CONFIG,
    validStatuses: VALID_STATUSES,
  });
}

export function listStudies(req, res) {
  try {
    const studies = db.prepare(`
      SELECT
        s.*,
        (SELECT COUNT(*) FROM nodes n WHERE n.study_id = s.id) AS node_count,
        (
          SELECT COUNT(*)
          FROM deviations d
          JOIN nodes n ON d.node_id = n.id
          WHERE n.study_id = s.id AND d.risk_level IN ('High', 'Extreme')
        ) AS high_extreme_count
      FROM studies s
      ORDER BY s.created_at DESC, s.id DESC
    `).all();

    res.json(studies);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load HAZOP studies.' });
  }
}

export function getStudyById(req, res) {
  try {
    const studyId = Number(req.params.id);
    const study = db.prepare('SELECT * FROM studies WHERE id = ?').get(studyId);

    if (!study) {
      return res.status(404).json({ error: 'Study not found.' });
    }

    const nodes = db.prepare('SELECT * FROM nodes WHERE study_id = ? ORDER BY id ASC').all(studyId);

    const deviationsStmt = db.prepare('SELECT * FROM deviations WHERE node_id = ? ORDER BY id ASC');
    const enrichedNodes = nodes.map((node) => {
      const rawDeviations = deviationsStmt.all(node.id);
      const deviations = rawDeviations.map((d) => ({
        ...d,
        causes: JSON.parse(d.causes || '[]'),
        consequences: JSON.parse(d.consequences || '[]'),
        safeguards: JSON.parse(d.safeguards || '[]'),
        recommendations: JSON.parse(d.recommendations || '[]'),
      }));

      const riskCounts = { Low: 0, Medium: 0, High: 0, Extreme: 0, Unscored: 0 };
      for (const dev of deviations) {
        if (dev.risk_level && riskCounts[dev.risk_level] !== undefined) {
          riskCounts[dev.risk_level]++;
        } else {
          riskCounts.Unscored++;
        }
      }

      return {
        ...node,
        deviations,
        riskCounts,
      };
    });

    res.json({
      ...study,
      nodes: enrichedNodes,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load study details.' });
  }
}

export function createStudy(req, res) {
  try {
    const { title, facility_name, date, team_members } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Study title is required.' });
    }
    if (!facility_name || !facility_name.trim()) {
      return res.status(400).json({ error: 'Facility or process unit name is required.' });
    }
    if (!date || !date.trim()) {
      return res.status(400).json({ error: 'Study date is required.' });
    }

    const result = db.prepare(`
      INSERT INTO studies (title, facility_name, date, team_members)
      VALUES (?, ?, ?, ?)
    `).run(
      title.trim(),
      facility_name.trim(),
      date.trim(),
      (team_members || '').trim()
    );

    const created = db.prepare('SELECT * FROM studies WHERE id = ?').get(Number(result.lastInsertRowid));
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create study.' });
  }
}

export function deleteStudy(req, res) {
  try {
    const studyId = Number(req.params.id);
    const existing = db.prepare('SELECT id FROM studies WHERE id = ?').get(studyId);
    if (!existing) {
      return res.status(404).json({ error: 'Study not found.' });
    }

    db.prepare('DELETE FROM studies WHERE id = ?').run(studyId);
    res.json({ message: 'Study and associated nodes/deviations deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete study.' });
  }
}