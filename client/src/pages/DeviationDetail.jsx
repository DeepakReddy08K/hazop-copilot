import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';

const SEVERITY_LABELS = {
  1: '1 - Negligible',
  2: '2 - Minor',
  3: '3 - Moderate',
  4: '4 - Major',
  5: '5 - Catastrophic',
};

const LIKELIHOOD_LABELS = {
  1: '1 - Rare',
  2: '2 - Unlikely',
  3: '3 - Possible',
  4: '4 - Likely',
  5: '5 - Almost certain',
};

const SECTIONS = [
  { key: 'causes', label: 'Causes' },
  { key: 'consequences', label: 'Consequences' },
  { key: 'safeguards', label: 'Safeguards (Existing / Typical)' },
  { key: 'recommendations', label: 'Recommendations' },
];

function computeRiskPreview(sev, lik) {
  const s = Number(sev);
  const l = Number(lik);
  if (!s || !l || s < 1 || s > 5 || l < 1 || l > 5) {
    return { score: null, level: null, badgeClass: 'badge risk-unscored' };
  }
  const score = s * l;
  if (score <= 4) return { score, level: 'Low', badgeClass: 'badge risk-low' };
  if (score <= 9) return { score, level: 'Medium', badgeClass: 'badge risk-medium' };
  if (score <= 16) return { score, level: 'High', badgeClass: 'badge risk-high' };
  return { score, level: 'Extreme', badgeClass: 'badge risk-extreme' };
}

export default function DeviationDetail() {
  const { deviationId } = useParams();
  const navigate = useNavigate();

  const [deviation, setDeviation] = useState(null);
  const [form, setForm] = useState({
    description: '',
    causes: [],
    consequences: [],
    safeguards: [],
    recommendations: [],
    severity: '',
    likelihood: '',
    status: 'pending',
  });
  const [newItems, setNewItems] = useState({
    causes: '',
    consequences: '',
    safeguards: '',
    recommendations: '',
  });

  // AI suggestions state (never saved until accepted)
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiSuggestions, setAiSuggestions] = useState(null);
  const [editingAi, setEditingAi] = useState({}); // { "causes-0": "edited text" }

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saveNotice, setSaveNotice] = useState('');

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        setError('');
        const data = await api.getDeviation(deviationId);
        setDeviation(data);
        setForm({
          description: data.description || '',
          causes: data.causes || [],
          consequences: data.consequences || [],
          safeguards: data.safeguards || [],
          recommendations: data.recommendations || [],
          severity: data.severity ?? '',
          likelihood: data.likelihood ?? '',
          status: data.status || 'pending',
        });
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [deviationId]);

  function handleListItemChange(sectionKey, index, value) {
    setForm((prev) => {
      const updated = [...prev[sectionKey]];
      updated[index] = value;
      return { ...prev, [sectionKey]: updated };
    });
  }

  function handleRemoveListItem(sectionKey, index) {
    setForm((prev) => ({
      ...prev,
      [sectionKey]: prev[sectionKey].filter((_, i) => i !== index),
    }));
  }

  function handleAddListItem(sectionKey) {
    const text = (newItems[sectionKey] || '').trim();
    if (!text) return;
    setForm((prev) => ({
      ...prev,
      [sectionKey]: [...prev[sectionKey], text],
    }));
    setNewItems((prev) => ({ ...prev, [sectionKey]: '' }));
  }

  async function handleSuggestAi() {
    if (!deviation?.node_id) return;
    try {
      setAiLoading(true);
      setAiError('');
      setEditingAi({});
      const res = await api.suggestHazard(deviation.node_id, deviation.id);
      setAiSuggestions(res.suggestions);
    } catch (err) {
      setAiError(err.message);
    } finally {
      setAiLoading(false);
    }
  }

  function removeAiSuggestionItem(sectionKey, index) {
    setAiSuggestions((prev) => {
      if (!prev) return null;
      const next = {
        ...prev,
        [sectionKey]: prev[sectionKey].filter((_, i) => i !== index),
      };
      const remaining =
        next.causes.length +
        next.consequences.length +
        next.safeguards.length +
        next.recommendations.length;
      return remaining === 0 ? null : next;
    });
  }

  function handleAcceptAiItem(sectionKey, index, textOverride = null) {
    const rawText =
      textOverride !== null ? textOverride : aiSuggestions[sectionKey][index];
    const cleanText = String(rawText || '').trim();
    if (!cleanText) return;

    setForm((prev) => ({
      ...prev,
      [sectionKey]: [...prev[sectionKey], cleanText],
      status: prev.status === 'reviewed' ? 'reviewed' : 'ai-drafted',
    }));

    const editKey = `${sectionKey}-${index}`;
    setEditingAi((prev) => {
      const copy = { ...prev };
      delete copy[editKey];
      return copy;
    });

    removeAiSuggestionItem(sectionKey, index);
  }

  async function handleSave(e) {
    e.preventDefault();
    try {
      setSaving(true);
      setError('');
      setSaveNotice('');
      const updated = await api.updateDeviation(deviation.id, {
        description: form.description,
        causes: form.causes,
        consequences: form.consequences,
        safeguards: form.safeguards,
        recommendations: form.recommendations,
        severity: form.severity === '' ? null : Number(form.severity),
        likelihood: form.likelihood === '' ? null : Number(form.likelihood),
        status: form.status,
      });
      setDeviation((prev) => ({ ...prev, ...updated }));
      setSaveNotice('Deviation worksheet saved.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="card">Loading deviation worksheet...</div>;
  if (!deviation) return <div className="alert-error">{error || 'Deviation not found.'}</div>;

  const riskPreview = computeRiskPreview(form.severity, form.likelihood);

  return (
    <div>
      <div className="breadcrumbs">
        <Link to="/">Studies</Link>
        <span>/</span>
        <Link to={`/studies/${deviation.study?.id}`}>
          {deviation.study?.title || 'Study'}
        </Link>
        <span>/</span>
        <Link to={`/nodes/${deviation.node_id}`}>
          {deviation.node?.name || 'Node'}
        </Link>
        <span>/</span>
        <span>
          {deviation.parameter} - {deviation.guide_word}
        </span>
      </div>

      {/* Node Context Header */}
      <div className="card">
        <div style={{ fontSize: '0.82rem', color: '#526071', fontWeight: 600 }}>
          PROCESS NODE CONTEXT
        </div>
        <h2 style={{ margin: '0.2rem 0 0.4rem' }}>
          {deviation.node?.name} ({deviation.node?.equipment_type})
        </h2>
        <div>
          <strong>Design Intent:</strong> {deviation.node?.design_intent}
        </div>
        <div style={{ marginTop: '0.25rem' }}>
          <strong>Operating Conditions &amp; Chemicals:</strong>{' '}
          {deviation.node?.operating_conditions || 'Not specified'}
        </div>
      </div>

      <div className="page-header">
        <div>
          <h1 className="page-title">
            Deviation: {deviation.parameter} — {deviation.guide_word}
          </h1>
          <p className="page-subtitle">
            Review causes, consequences, safeguards, recommendations, and assign human-verified risk ranking
          </p>
        </div>

        <div className="btn-group">
          <button
            type="button"
            className="btn btn-primary"
            disabled={aiLoading}
            onClick={handleSuggestAi}
          >
            {aiLoading ? 'Generating AI Draft...' : 'Suggest with AI'}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => navigate(`/nodes/${deviation.node_id}`)}
          >
            Back to Node
          </button>
        </div>
      </div>

      {error && <div className="alert-error">{error}</div>}
      {aiError && <div className="alert-error">{aiError}</div>}
      {saveNotice && <div className="alert-info">{saveNotice}</div>}

      {/* AI Suggestion Review Panel */}
      {aiSuggestions && (
        <div className="ai-panel">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '0.75rem',
            }}
          >
            <strong>AI suggestions (draft, review before accepting)</strong>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setAiSuggestions(null)}
            >
              Dismiss All
            </button>
          </div>

          <div className="grid-2">
            {SECTIONS.map(({ key, label }) => {
              const items = aiSuggestions[key] || [];
              if (items.length === 0) return null;
              return (
                <div key={key}>
                  <div style={{ fontWeight: 600, marginBottom: '0.4rem' }}>
                    {label}
                  </div>
                  {items.map((item, idx) => {
                    const editKey = `${key}-${idx}`;
                    const isEditing = Object.prototype.hasOwnProperty.call(
                      editingAi,
                      editKey
                    );
                    return (
                      <div key={idx} className="ai-item-card">
                        {isEditing ? (
                          <div>
                            <textarea
                              rows="2"
                              className="form-control"
                              value={editingAi[editKey]}
                              onChange={(e) =>
                                setEditingAi((prev) => ({
                                  ...prev,
                                  [editKey]: e.target.value,
                                }))
                              }
                            />
                            <div
                              className="btn-group"
                              style={{ marginTop: '0.4rem' }}
                            >
                              <button
                                type="button"
                                className="btn btn-sm btn-primary"
                                onClick={() =>
                                  handleAcceptAiItem(
                                    key,
                                    idx,
                                    editingAi[editKey]
                                  )
                                }
                              >
                                Save &amp; Accept
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm"
                                onClick={() =>
                                  setEditingAi((prev) => {
                                    const copy = { ...prev };
                                    delete copy[editKey];
                                    return copy;
                                  })
                                }
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div>
                            <div style={{ fontSize: '0.9rem', marginBottom: '0.45rem' }}>
                              {item}
                            </div>
                            <div className="btn-group">
                              <button
                                type="button"
                                className="btn btn-sm btn-primary"
                                onClick={() => handleAcceptAiItem(key, idx)}
                              >
                                Accept
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm"
                                onClick={() =>
                                  setEditingAi((prev) => ({
                                    ...prev,
                                    [editKey]: item,
                                  }))
                                }
                              >
                                Edit then accept
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm btn-danger"
                                onClick={() => removeAiSuggestionItem(key, idx)}
                              >
                                Dismiss
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Editable HAZOP Worksheet Form */}
      <form onSubmit={handleSave}>
        <div className="card">
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="description">Deviation Description</label>
            <input
              id="description"
              className="form-control"
              value={form.description}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, description: e.target.value }))
              }
            />
          </div>
        </div>

        <div className="grid-2">
          {SECTIONS.map(({ key, label }) => (
            <div key={key} className="card">
              <h3 style={{ marginTop: 0, fontSize: '1.02rem' }}>{label}</h3>

              {form[key].length === 0 ? (
                <p style={{ color: '#64748b', fontSize: '0.88rem' }}>
                  No items recorded yet.
                </p>
              ) : (
                form[key].map((item, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      gap: '0.45rem',
                      marginBottom: '0.5rem',
                      alignItems: 'flex-start',
                    }}
                  >
                    <textarea
                      rows="2"
                      className="form-control"
                      value={item}
                      onChange={(e) =>
                        handleListItemChange(key, idx, e.target.value)
                      }
                    />
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={() => handleRemoveListItem(key, idx)}
                    >
                      Remove
                    </button>
                  </div>
                ))
              )}

              <div style={{ display: 'flex', gap: '0.45rem', marginTop: '0.6rem' }}>
                <input
                  className="form-control"
                  placeholder={`Add new ${label.toLowerCase()} item...`}
                  value={newItems[key]}
                  onChange={(e) =>
                    setNewItems((prev) => ({ ...prev, [key]: e.target.value }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddListItem(key);
                    }
                  }}
                />
                <button
                  type="button"
                  className="btn"
                  onClick={() => handleAddListItem(key)}
                >
                  Add
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Human Risk Ranking & Engineering Review Sign-off */}
        <div className="card">
          <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>
            Risk Ranking &amp; Engineering Review Status (Engineer Input Only)
          </h3>
          <div className="grid-2">
            <div className="form-group">
              <label htmlFor="severity">Severity (S)</label>
              <select
                id="severity"
                className="form-control"
                value={form.severity}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, severity: e.target.value }))
                }
              >
                <option value="">-- Select Severity (1-5) --</option>
                {Object.entries(SEVERITY_LABELS).map(([val, lbl]) => (
                  <option key={val} value={val}>
                    {lbl}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="likelihood">Likelihood (L)</label>
              <select
                id="likelihood"
                className="form-control"
                value={form.likelihood}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, likelihood: e.target.value }))
                }
              >
                <option value="">-- Select Likelihood (1-5) --</option>
                {Object.entries(LIKELIHOOD_LABELS).map(([val, lbl]) => (
                  <option key={val} value={val}>
                    {lbl}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Calculated Risk Score (S × L)</label>
              <div style={{ paddingTop: '0.4rem' }}>
                <span
                  className={riskPreview.badgeClass}
                  style={{ fontSize: '0.95rem', padding: '0.35rem 0.75rem' }}
                >
                  {riskPreview.score
                    ? `${riskPreview.score} — ${riskPreview.level}`
                    : 'Not scored (select S and L)'}
                </span>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="status">Review Status</label>
              <select
                id="status"
                className="form-control"
                value={form.status}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, status: e.target.value }))
                }
              >
                <option value="pending">pending</option>
                <option value="ai-drafted">ai-drafted</option>
                <option value="reviewed">reviewed</option>
                <option value="not applicable">not applicable</option>
              </select>
            </div>
          </div>

          <div className="btn-group" style={{ marginTop: '0.5rem' }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Deviation'}
            </button>
            <Link to={`/nodes/${deviation.node_id}`} className="btn">
              Cancel
            </Link>
          </div>
        </div>
      </form>
    </div>
  );
}