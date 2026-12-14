export const GEMINI_MODEL = 'gemini-3.5-flash-lite';

export const EQUIPMENT_TYPES = [
  'Storage tank',
  'Reactor',
  'Heat exchanger',
  'Pipeline',
  'Pump',
  'Distillation column',
  'Other',
];

// Valid parameter x guide word combinations per IEC 61882 process logic
export const PARAMETER_GUIDE_WORDS = {
  Flow: ['No', 'More', 'Less', 'Reverse', 'As well as', 'Other than'],
  Pressure: ['More', 'Less'],
  Temperature: ['More', 'Less'],
  Level: ['No', 'More', 'Less'],
  Composition: ['As well as', 'Part of', 'Other than'],
};

export const VALID_STATUSES = [
  'pending',
  'ai-drafted',
  'reviewed',
  'not applicable',
];

export const RISK_MATRIX_CONFIG = {
  severity: {
    1: 'Negligible',
    2: 'Minor',
    3: 'Moderate',
    4: 'Major',
    5: 'Catastrophic',
  },
  likelihood: {
    1: 'Rare',
    2: 'Unlikely',
    3: 'Possible',
    4: 'Likely',
    5: 'Almost certain',
  },
  levels: [
    { min: 1, max: 4, label: 'Low', color: 'green' },
    { min: 5, max: 9, label: 'Medium', color: 'yellow' },
    { min: 10, max: 16, label: 'High', color: 'orange' },
    { min: 17, max: 25, label: 'Extreme', color: 'red' },
  ],
};

export function calculateRisk(severity, likelihood) {
  if (!severity || !likelihood) {
    return { risk_score: null, risk_level: null };
  }
  const s = Number(severity);
  const l = Number(likelihood);
  if (!Number.isInteger(s) || !Number.isInteger(l) || s < 1 || s > 5 || l < 1 || l > 5) {
    return { risk_score: null, risk_level: null };
  }
  const score = s * l;
  const band = RISK_MATRIX_CONFIG.levels.find(
    (lvl) => score >= lvl.min && score <= lvl.max
  );
  return {
    risk_score: score,
    risk_level: band ? band.label : null,
  };
}