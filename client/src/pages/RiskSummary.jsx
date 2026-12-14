import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client';

const SEVERITIES = [
  { value: 5, label: '5 - Catastrophic' },
  { value: 4, label: '4 - Major' },
  { value: 3, label: '3 - Moderate' },
  { value: 2, label: '2 - Minor' },
  { value: 1, label: '1 - Negligible' },
];

const LIKELIHOODS = [
  { value: 1, label: '1 - Rare' },
  { value: 2, label: '2 - Unlikely' },
  { value: 3, label: '3 - Possible' },
  { value: 4, label: '4 - Likely' },
  { value: 5, label: '5 - Almost certain' },
];

function getCellColor(score) {
  if (score <= 4) return '#dcfce7'; // green
  if (score <= 9) return '#fef9c3'; // yellow
  if (score <= 16) return '#ffedd5'; // orange
  return '#fee2e2'; // red
}

export default function RiskSummary() {
  const { studyId } = useParams();
  const [study, setStudy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const data = await api.getStudy(studyId);
        setStudy(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [studyId]);

  if (loading) return <div className="card">Loading risk summary...</div>;
  if (error) return <div className="alert-error">{error}</div>;
  if (!study) return <div className="alert-error">Study not found.</div>;

  const allDeviations = [];
  for (const node of study.nodes) {
    for (const dev of node.deviations) {
      allDeviations.push({
        ...dev,
        nodeName: node.name,
      });
    }
  }

  const levelCounts = { Low: 0, Medium: 0, High: 0, Extreme: 0, Unscored: 0 };
  const cellCounts = {};

  for (const d of allDeviations) {
    if (d.risk_level && levelCounts[d.risk_level] !== undefined) {
      levelCounts[d.risk_level]++;
    } else {
      levelCounts.Unscored++;
    }
    if (d.severity && d.likelihood) {
      const key = `${d.severity}-${d.likelihood}`;
      cellCounts[key] = (cellCounts[key] || 0) + 1;
    }
  }

  const highExtremeDeviations = allDeviations
    .filter((d) => d.risk_level === 'High' || d.risk_level === 'Extreme')
    .sort((a, b) => (b.risk_score || 0) - (a.risk_score || 0));

  return (
    <div>
      <div className="breadcrumbs">
        <Link to="/">Studies</Link>
        <span>/</span>
        <Link to={`/studies/${study.id}`}>{study.title}</Link>
        <span>/</span>
        <span>Risk Summary</span>
      </div>

      <div className="page-header">
        <div>
          <h1 className="page-title">5×5 Process Risk Summary</h1>
          <p className="page-subtitle">
            {study.title} — {study.facility_name}
          </p>
        </div>
        <Link to={`/studies/${study.id}`} className="btn">
          Back to Study
        </Link>
      </div>

      {/* Counts per Risk Level */}
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Risk Distribution Across Study</h3>
        <div className="btn-group">
          <span className="badge risk-low" style={{ fontSize: '0.92rem', padding: '0.4rem 0.8rem' }}>
            Low (1–4): {levelCounts.Low}
          </span>
          <span className="badge risk-medium" style={{ fontSize: '0.92rem', padding: '0.4rem 0.8rem' }}>
            Medium (5–9): {levelCounts.Medium}
          </span>
          <span className="badge risk-high" style={{ fontSize: '0.92rem', padding: '0.4rem 0.8rem' }}>
            High (10–16): {levelCounts.High}
          </span>
          <span className="badge risk-extreme" style={{ fontSize: '0.92rem', padding: '0.4rem 0.8rem' }}>
            Extreme (17–25): {levelCounts.Extreme}
          </span>
          <span className="badge risk-unscored" style={{ fontSize: '0.92rem', padding: '0.4rem 0.8rem' }}>
            Unscored: {levelCounts.Unscored}
          </span>
        </div>
      </div>

      {/* 5x5 Matrix Grid */}
      <div className="card">
        <h3 style={{ marginTop: 0 }}>5×5 Risk Matrix (Severity × Likelihood)</h3>
        <div className="table-wrap">
          <table className="matrix-table">
            <thead>
              <tr>
                <th>Severity \ Likelihood</th>
                {LIKELIHOODS.map((l) => (
                  <th key={l.value}>{l.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SEVERITIES.map((s) => (
                <tr key={s.value}>
                  <th>{s.label}</th>
                  {LIKELIHOODS.map((l) => {
                    const score = s.value * l.value;
                    const count = cellCounts[`${s.value}-${l.value}`] || 0;
                    return (
                      <td
                        key={l.value}
                        style={{ backgroundColor: getCellColor(score) }}
                      >
                        <div style={{ fontSize: '0.75rem', color: '#475569' }}>
                          Score {score}
                        </div>
                        <div style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                          {count}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* High and Extreme Risk Register */}
      <div className="card">
        <h3 style={{ marginTop: 0 }}>
          High &amp; Extreme Risk Deviations ({highExtremeDeviations.length})
        </h3>
        {highExtremeDeviations.length === 0 ? (
          <p style={{ color: '#526071' }}>
            No High or Extreme risk deviations recorded in this study.
          </p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Process Node</th>
                  <th>Deviation</th>
                  <th>Risk Score</th>
                  <th>Recommendations / Action Items</th>
                </tr>
              </thead>
              <tbody>
                {highExtremeDeviations.map((dev) => (
                  <tr key={dev.id}>
                    <td>
                      <Link to={`/nodes/${dev.node_id}`}>{dev.nodeName}</Link>
                    </td>
                    <td>
                      <Link to={`/deviations/${dev.id}`} style={{ fontWeight: 600 }}>
                        {dev.parameter} - {dev.guide_word}
                      </Link>
                      <div style={{ fontSize: '0.82rem', color: '#526071' }}>
                        {dev.description}
                      </div>
                    </td>
                    <td>
                      <span
                        className={`badge risk-${dev.risk_level.toLowerCase()}`}
                      >
                        {dev.risk_score} ({dev.risk_level})
                      </span>
                    </td>
                    <td>
                      {dev.recommendations.length > 0 ? (
                        <ul className="compact-list">
                          {dev.recommendations.map((r, i) => (
                            <li key={i}>{r}</li>
                          ))}
                        </ul>
                      ) : (
                        <span style={{ color: '#94a3b8' }}>
                          No recommendations recorded
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}