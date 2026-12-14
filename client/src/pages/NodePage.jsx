import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';

function riskBadgeClass(level) {
  if (!level) return 'badge risk-unscored';
  return `badge risk-${level.toLowerCase()}`;
}

export default function NodePage() {
  const { nodeId } = useParams();
  const navigate = useNavigate();

  const [node, setNode] = useState(null);
  const [paramGuideWords, setParamGuideWords] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Generator modal/panel state
  const [showGenerator, setShowGenerator] = useState(false);
  const [checkedCombos, setCheckedCombos] = useState({});
  const [generating, setGenerating] = useState(false);

  // Custom deviation form state
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customDev, setCustomDev] = useState({
    parameter: '',
    guide_word: '',
    description: '',
  });

  // Bulk AI draft state
  const [bulkProgress, setBulkProgress] = useState(null);
  const [bulkReport, setBulkReport] = useState('');

  async function loadData() {
    try {
      setLoading(true);
      setError('');
      const [nodeData, cfg] = await Promise.all([
        api.getNode(nodeId),
        api.getConfig(),
      ]);
      setNode(nodeData);
      const map = cfg.parameterGuideWords || {};
      setParamGuideWords(map);

      // Default all valid parameter x guide word checkboxes to ticked
      const defaults = {};
      Object.entries(map).forEach(([param, gws]) => {
        gws.forEach((gw) => {
          defaults[`${param}::${gw}`] = true;
        });
      });
      setCheckedCombos(defaults);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [nodeId]);

  function toggleCombo(key) {
    setCheckedCombos((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  async function handleGenerateConfirm() {
    const selections = Object.entries(checkedCombos)
      .filter(([, checked]) => checked)
      .map(([key]) => {
        const [parameter, guide_word] = key.split('::');
        return { parameter, guide_word };
      });

    if (selections.length === 0) {
      setError('Select at least one Parameter × Guide Word combination.');
      return;
    }

    try {
      setGenerating(true);
      setError('');
      await api.generateDeviations(nodeId, selections);
      setShowGenerator(false);
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  }

  async function handleCreateCustom(e) {
    e.preventDefault();
    if (!customDev.parameter.trim() || !customDev.guide_word.trim()) {
      setError('Parameter and Guide Word are required for a custom deviation.');
      return;
    }
    try {
      setError('');
      await api.createCustomDeviation(nodeId, customDev);
      setCustomDev({ parameter: '', guide_word: '', description: '' });
      setShowCustomForm(false);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteDeviation(e, dev) {
    e.stopPropagation();
    const confirmed = window.confirm(
      `Delete deviation "${dev.description}" (${dev.parameter} - ${dev.guide_word})?`
    );
    if (!confirmed) return;

    try {
      await api.deleteDeviation(dev.id);
      setNode((prev) => ({
        ...prev,
        deviations: prev.deviations.filter((d) => d.id !== dev.id),
      }));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleBulkDraft() {
    const pendingList = (node?.deviations || []).filter(
      (d) => d.status === 'pending'
    );
    if (pendingList.length === 0) {
      setBulkReport('No pending deviations available to draft.');
      return;
    }

    setError('');
    setBulkReport('');
    let succeeded = 0;
    const failed = [];

    for (let i = 0; i < pendingList.length; i++) {
      const dev = pendingList[i];
      setBulkProgress({
        current: i + 1,
        total: pendingList.length,
        label: `${dev.parameter} - ${dev.guide_word}`,
      });

      try {
        const res = await api.suggestHazard(node.id, dev.id);
        const s = res.suggestions;
        await api.updateDeviation(dev.id, {
          description: dev.description,
          causes: s.causes,
          consequences: s.consequences,
          safeguards: s.safeguards,
          recommendations: s.recommendations,
          severity: dev.severity,
          likelihood: dev.likelihood,
          status: 'ai-drafted',
        });
        succeeded++;
      } catch (err) {
        failed.push(`${dev.parameter} - ${dev.guide_word} (${err.message})`);
      }

      // Short delay between calls to respect API rate limits
      if (i < pendingList.length - 1) {
        await new Promise((r) => setTimeout(r, 900));
      }
    }

    setBulkProgress(null);
    await loadData();

    if (failed.length > 0) {
      setBulkReport(
        `Drafted ${succeeded} deviation(s). Failed (${failed.length}): ${failed.join('; ')}`
      );
    } else {
      setBulkReport(
        `Successfully drafted ${succeeded} pending deviation(s) with AI. Click any row to review and score risk.`
      );
    }
  }

  if (loading) return <div className="card">Loading process node...</div>;
  if (!node) return <div className="alert-error">{error || 'Node not found.'}</div>;

  const pendingCount = node.deviations.filter((d) => d.status === 'pending').length;

  return (
    <div>
      <div className="breadcrumbs">
        <Link to="/">Studies</Link>
        <span>/</span>
        <Link to={`/studies/${node.study_id}`}>
          {node.study?.title || 'Study'}
        </Link>
        <span>/</span>
        <span>{node.name}</span>
      </div>

      <div className="page-header">
        <div>
          <h1 className="page-title">{node.name}</h1>
          <p className="page-subtitle">
            <strong>Equipment:</strong> {node.equipment_type} &bull;{' '}
            <strong>Design Intent:</strong> {node.design_intent}
          </p>
        </div>

        <div className="btn-group">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setShowGenerator((v) => !v);
              setShowCustomForm(false);
            }}
          >
            Generate Deviations
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setShowCustomForm((v) => !v);
              setShowGenerator(false);
            }}
          >
            + Custom Deviation
          </button>
          <button
            type="button"
            className="btn"
            disabled={Boolean(bulkProgress) || pendingCount === 0}
            onClick={handleBulkDraft}
          >
            {bulkProgress
              ? `Drafting ${bulkProgress.current}/${bulkProgress.total}...`
              : `Draft all pending deviations with AI (${pendingCount})`}
          </button>
        </div>
      </div>

      <div className="card">
        <div>
          <strong>Operating Conditions &amp; Chemicals:</strong>{' '}
          {node.operating_conditions || 'Not specified'}
        </div>
        {node.notes && (
          <div style={{ marginTop: '0.35rem' }}>
            <strong>Notes / Existing Equipment:</strong> {node.notes}
          </div>
        )}
      </div>

      {error && <div className="alert-error">{error}</div>}
      {bulkProgress && (
        <div className="alert-info">
          Running sequential AI hazard drafting ({bulkProgress.current} of{' '}
          {bulkProgress.total}): <strong>{bulkProgress.label}</strong>...
        </div>
      )}
      {bulkReport && <div className="alert-info">{bulkReport}</div>}

      {showGenerator && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>
            Select Parameter × Guide Word Combinations (IEC 61882)
          </h3>
          <p className="page-subtitle" style={{ marginBottom: '1rem' }}>
            Only physically meaningful combinations are shown. Untick any deviations not applicable to this node.
          </p>
          <div className="grid-2">
            {Object.entries(paramGuideWords).map(([param, guideWords]) => (
              <div key={param} className="card" style={{ marginBottom: 0 }}>
                <strong>{param}</strong>
                <div style={{ marginTop: '0.5rem' }}>
                  {guideWords.map((gw) => {
                    const key = `${param}::${gw}`;
                    return (
                      <label
                        key={key}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.45rem',
                          marginBottom: '0.3rem',
                          fontWeight: 400,
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(checkedCombos[key])}
                          onChange={() => toggleCombo(key)}
                        />
                        <span>
                          {gw} {param.toLowerCase()}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <div className="btn-group" style={{ marginTop: '1rem' }}>
            <button
              type="button"
              className="btn btn-primary"
              disabled={generating}
              onClick={handleGenerateConfirm}
            >
              {generating ? 'Generating...' : 'Confirm & Create Deviations'}
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => setShowGenerator(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {showCustomForm && (
        <div className="card" style={{ maxWidth: '640px' }}>
          <h3 style={{ marginTop: 0 }}>Add Custom Process Deviation</h3>
          <form onSubmit={handleCreateCustom}>
            <div className="grid-2">
              <div className="form-group">
                <label>Parameter *</label>
                <input
                  className="form-control"
                  placeholder="e.g., Agitation, pH, Viscosity"
                  value={customDev.parameter}
                  onChange={(e) =>
                    setCustomDev((p) => ({ ...p, parameter: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="form-group">
                <label>Guide Word *</label>
                <input
                  className="form-control"
                  placeholder="e.g., No, High, Intermittent"
                  value={customDev.guide_word}
                  onChange={(e) =>
                    setCustomDev((p) => ({ ...p, guide_word: e.target.value }))
                  }
                  required
                />
              </div>
            </div>
            <div className="form-group">
              <label>Deviation Description (optional)</label>
              <input
                className="form-control"
                placeholder="Defaults to '<Guide Word> <parameter>'"
                value={customDev.description}
                onChange={(e) =>
                  setCustomDev((p) => ({ ...p, description: e.target.value }))
                }
              />
            </div>
            <div className="btn-group">
              <button type="submit" className="btn btn-primary">
                Add Deviation
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => setShowCustomForm(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {node.deviations.length === 0 ? (
        <div className="card">
          <p>
            No deviations generated for this node yet. Click{' '}
            <strong>Generate Deviations</strong> to populate the HAZOP worksheet.
          </p>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Deviation</th>
                <th>Causes</th>
                <th>Consequences</th>
                <th>Safeguards</th>
                <th>Recommendations</th>
                <th>Risk</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {node.deviations.map((dev) => (
                <tr
                  key={dev.id}
                  className="clickable-row"
                  onClick={() => navigate(`/deviations/${dev.id}`)}
                >
                  <td>
                    <strong>
                      {dev.parameter} - {dev.guide_word}
                    </strong>
                    <div style={{ fontSize: '0.82rem', color: '#526071' }}>
                      {dev.description}
                    </div>
                  </td>
                  <td>
                    {dev.causes.length > 0 ? (
                      <ul className="compact-list">
                        {dev.causes.map((c, idx) => (
                          <li key={idx}>{c}</li>
                        ))}
                      </ul>
                    ) : (
                      <span style={{ color: '#94a3b8' }}>—</span>
                    )}
                  </td>
                  <td>
                    {dev.consequences.length > 0 ? (
                      <ul className="compact-list">
                        {dev.consequences.map((c, idx) => (
                          <li key={idx}>{c}</li>
                        ))}
                      </ul>
                    ) : (
                      <span style={{ color: '#94a3b8' }}>—</span>
                    )}
                  </td>
                  <td>
                    {dev.safeguards.length > 0 ? (
                      <ul className="compact-list">
                        {dev.safeguards.map((s, idx) => (
                          <li key={idx}>{s}</li>
                        ))}
                      </ul>
                    ) : (
                      <span style={{ color: '#94a3b8' }}>—</span>
                    )}
                  </td>
                  <td>
                    {dev.recommendations.length > 0 ? (
                      <ul className="compact-list">
                        {dev.recommendations.map((r, idx) => (
                          <li key={idx}>{r}</li>
                        ))}
                      </ul>
                    ) : (
                      <span style={{ color: '#94a3b8' }}>—</span>
                    )}
                  </td>
                  <td>
                    <span className={riskBadgeClass(dev.risk_level)}>
                      {dev.risk_level
                        ? `${dev.risk_score} (${dev.risk_level})`
                        : 'Unscored'}
                    </span>
                  </td>
                  <td>
                    <span
                      className={`badge ${
                        dev.status === 'reviewed'
                          ? 'status-reviewed'
                          : dev.status === 'ai-drafted'
                          ? 'status-ai-drafted'
                          : 'status-badge'
                      }`}
                    >
                      {dev.status}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={(e) => handleDeleteDeviation(e, dev)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}