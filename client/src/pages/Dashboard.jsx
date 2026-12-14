import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';

export default function Dashboard() {
  const [studies, setStudies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadStudies() {
    try {
      setLoading(true);
      setError('');
      const data = await api.getStudies();
      setStudies(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStudies();
  }, []);

  async function handleDelete(study) {
    const confirmed = window.confirm(
      `Delete HAZOP study "${study.title}"? This will permanently delete all associated process nodes and deviations.`
    );
    if (!confirmed) return;

    try {
      await api.deleteStudy(study.id);
      setStudies((prev) => prev.filter((s) => s.id !== study.id));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">HAZOP Studies</h1>
          <p className="page-subtitle">
            Process Hazard Analysis (PHA) studies across chemical process units and facilities
          </p>
        </div>
        <Link to="/studies/new" className="btn btn-primary">
          + New Study
        </Link>
      </div>

      {error && <div className="alert-error">{error}</div>}

      {loading ? (
        <div className="card">Loading HAZOP studies...</div>
      ) : studies.length === 0 ? (
        <div className="card">
          <p>No HAZOP studies found. Create your first process safety study to begin.</p>
          <Link to="/studies/new" className="btn btn-primary">
            + Create First Study
          </Link>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Study Title</th>
                <th>Facility / Process Unit</th>
                <th>Date</th>
                <th>Process Nodes</th>
                <th>High / Extreme Risks</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {studies.map((study) => (
                <tr key={study.id}>
                  <td>
                    <Link to={`/studies/${study.id}`} style={{ fontWeight: 600 }}>
                      {study.title}
                    </Link>
                  </td>
                  <td>{study.facility_name}</td>
                  <td>{study.date}</td>
                  <td>{study.node_count}</td>
                  <td>
                    {study.high_extreme_count > 0 ? (
                      <span className="badge risk-high">
                        {study.high_extreme_count} High / Extreme
                      </span>
                    ) : (
                      <span className="badge risk-low">0 High / Extreme</span>
                    )}
                  </td>
                  <td>
                    <div className="btn-group">
                      <Link
                        to={`/studies/${study.id}`}
                        className="btn btn-sm btn-primary"
                      >
                        Open Study
                      </Link>
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        onClick={() => handleDelete(study)}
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