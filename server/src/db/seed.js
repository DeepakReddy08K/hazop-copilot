import db from './database.js';
import { calculateRisk } from '../config/hazopConfig.js';

function seed() {
  console.log('Seeding HAZOP Assistant database...');

  db.exec('DELETE FROM deviations; DELETE FROM nodes; DELETE FROM studies;');
  db.exec("DELETE FROM sqlite_sequence WHERE name IN ('studies', 'nodes', 'deviations');");

  // 1. Study
  const insertStudy = db.prepare(`
    INSERT INTO studies (title, facility_name, date, team_members)
    VALUES (?, ?, ?, ?)
  `);

  const studyResult = insertStudy.run(
    'Ammonia Storage Facility',
    'Anhydrous Ammonia Storage Unit - Area 100',
    '2026-12-14',
    'K. Deepak Reddy (Process Engineer), R. Sharma (Process Safety Lead), A. Verma (Plant Operations)'
  );
  const studyId = Number(studyResult.lastInsertRowid);

  // 2. Node
  const insertNode = db.prepare(`
    INSERT INTO nodes (study_id, name, equipment_type, design_intent, operating_conditions, notes)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const nodeResult = insertNode.run(
    studyId,
    'Ammonia storage tank T-101',
    'Storage tank',
    'Store liquid ammonia at 8 bar and 25 °C',
    'Chemical: Anhydrous Liquid Ammonia (NH3, toxic & flammable gas at ambient conditions); Operating Pressure: 8.0 bar(g); Design Pressure: 12.0 bar(g); Operating Temp: 25 °C; Volume: 150 m³.',
    'Protected by dual Pressure Safety Valves (PSV-101A/B), High Level Alarm (LAH-101), and automatic water deluge system.'
  );
  const nodeId = Number(nodeResult.lastInsertRowid);

  // 3. Sample Deviations
  const insertDeviation = db.prepare(`
    INSERT INTO deviations (
      node_id, parameter, guide_word, description,
      causes, consequences, safeguards, recommendations,
      severity, likelihood, risk_score, risk_level, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const risk1 = calculateRisk(5, 2); // 10 -> High
  insertDeviation.run(
    nodeId,
    'Pressure',
    'More',
    'More pressure',
    JSON.stringify([
      'External pool fire or loss of vapor-recovery condenser cooling causing rapid NH3 vaporization.',
      'Tanker unloading into T-101 with closed or obstructed vapor balance line.'
    ]),
    JSON.stringify([
      'Vessel overpressure above 12 bar(g) design rating, risking shell rupture and toxic ammonia dispersion.'
    ]),
    JSON.stringify([
      'Dual Pressure Safety Valves (PSV-101A/B) set at 11.5 bar(g) venting to ammonia scrubber.',
      'High-pressure alarm (PAH-101) at 9.5 bar(g) in control room.'
    ]),
    JSON.stringify([
      'Verify PSV-101A/B relief sizing against full external fire heat-load scenario.',
      'Install independent High-High Pressure Trip (PAHH-101) interlocked to stop unloading pump.'
    ]),
    5,
    2,
    risk1.risk_score,
    risk1.risk_level,
    'reviewed'
  );

  const risk2 = calculateRisk(4, 3); // 12 -> High
  insertDeviation.run(
    nodeId,
    'Level',
    'More',
    'More level',
    JSON.stringify([
      'Level transmitter LT-101 fails low during bulk unloading, masking rising liquid inventory.',
      'Operator fails to close feed valve at 85% maximum safe fill limit.'
    ]),
    JSON.stringify([
      'Liquid ammonia carryover into vapor header and potential hydraulic overpressurization of T-101.'
    ]),
    JSON.stringify([
      'Independent High Level Alarm (LAH-101) set at 85% tank capacity.'
    ]),
    JSON.stringify([
      'Install SIL-2 independent High-High Level Switch (LSHH-101) at 90% to trip inlet ESD valve XV-101.'
    ]),
    4,
    3,
    risk2.risk_score,
    risk2.risk_level,
    'reviewed'
  );

  // Pending deviation ready for AI drafting demo
  insertDeviation.run(
    nodeId,
    'Temperature',
    'More',
    'More temperature',
    JSON.stringify([]),
    JSON.stringify([]),
    JSON.stringify([]),
    JSON.stringify([]),
    null,
    null,
    null,
    null,
    'pending'
  );

  console.log('Seed completed: "Ammonia Storage Facility" with node "Ammonia storage tank T-101".');
}

seed();