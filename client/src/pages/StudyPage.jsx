import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { exportStudyToPdf, exportStudyToExcel } from '../utils/exporters';

export default function StudyPage() {
  const { studyId } = useParams();
  const [study, setStudy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadStudy() {
    try {
      setLoading(true);
      setError('');
      const data = await api.getStudy(studyId);
      setStudy(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStudy();
  }, [studyId]);

  async function handleDeleteNode(node) {
    const confirmed = window.confirm(
      `Delete process node "${node.name}"? All deviations inside this node will also be deleted.`
    );
    if (!confirmed) return;

    try {
      await api.deleteNode(node.id);
      setStudy((prev) => ({
        ...prev,
        nodes: prev.nodes.filter((n) => n.id !== node.id),
      }));
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) return <div className="card">Loading HAZOP study...</div>;
  if (error) return <div className="alert-error">{error}</div>;
  if (!study) return <div className="alert-error">Study not found.</div>;

  return (
    <div>
      <div className="breadcrumbs">
        <Link to="/">Studies</Link>
        <span>/</span>
        <span>{study.title}</span>
      </div>

      <div className="page-header">
        <div>
          <h1 className="page-title">{study.title}</h1>
          <p className="page-subtitle">
            <strong>Facility / Process:</strong> {study.facility_name} &bull;{' '}
            <strong>Date:</strong> {study.date}
          </p>
          {study.team_members && (
            <p className="page-subtitle">
              <strong>HAZOP Team:</strong> {study.team_members}
            </p>
          )}
        </div>

        <div className="btn-group">
          <Link to={`/studies/${study.id}/risk-summary`} className="btn">
            5×5 Risk Summary
          </Link>
          <button
            type="button"
            className="btn"
            onClick={() => exportStudyToPdf(study)}
          >
            Export PDF
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => exportStudyToExcel(study)}
          >
            Export Excel
          </button>
          <Link to={`/studies/${study.id}/nodes/new`} className="btn btn-primary">
            + Add Node
          </Link>
        </div>
      </div>

      {study.nodes.length === 0 ? (
        <div className="card">
          <p>
            No process nodes defined yet. Divide your P&amp;ID into logical sections
            (e.g., reactor, feed pump, heat exchanger, storage vessel) and add your first node.
          </p>
          <Link to={`/studies/${study.id}/nodes/new`} className="btn btn-primary">
            + Add First Process Node
          </Link>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Process Node</th>
                <th>Equipment</th>
                <th>Design Intent</th>
                <th>Deviations by Risk Level</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {study.nodes.map((node) => (
                <tr key={node.id}>
                  <td>
                    <Link to={`/nodes/${node.id}`} style={{ fontWeight: 600 }}>
                      {node.name}
                    </Link>
                  </td>
                  <td>{node.equipment_type}</td>
                  <td>{node.design_intent}</td>
                  <td>
                    <div className="btn-group">
                      <span className="badge risk-low">Low: {node.riskCounts.Low}</span>
                      <span className="badge risk-medium">Med: {node.riskCounts.Medium}</span>
                      <span className="badge risk-high">High: {node.riskCounts.High}</span>
                      <span className="badge risk-extreme">Ext: {node.riskCounts.Extreme}</span>
                      {node.riskCounts.Unscored > 0 && (
                        <span className="badge risk-unscored">
                          Unscored: {node.riskCounts.Unscored}
                        </span>
                      )}
                    </div>
                  </td>
                  <td>
                    <div className="btn-group">
                      <Link to={`/nodes/${node.id}`} className="btn btn-sm btn-primary">
                        Open Node
                      </Link>
                      <Link
                        to={`/studies/${study.id}/nodes/${node.id}/edit`}
                        className="btn btn-sm"
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        onClick={() => handleDeleteNode(node)}
                      >
                        Delete
                      </button>
                    </div>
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