import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';

export default function CreateStudy() {
  const navigate = useNavigate();
  const today = new Date().toISOString().split('T')[0];

  const [form, setForm] = useState({
    title: '',
    facility_name: '',
    date: today,
    team_members: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.title.trim() || !form.facility_name.trim() || !form.date.trim()) {
      setError('Study title, facility/process name, and date are required.');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      const created = await api.createStudy(form);
      navigate(`/studies/${created.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <div className="breadcrumbs">
        <Link to="/">Studies</Link>
        <span>/</span>
        <span>New Study</span>
      </div>

      <div className="page-header">
        <div>
          <h1 className="page-title">Create New HAZOP Study</h1>
          <p className="page-subtitle">
            Define the process unit scope, review date, and multidisciplinary HAZOP team
          </p>
        </div>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="card" style={{ maxWidth: '720px' }}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="title">Study Title *</label>
            <input
              id="title"
              name="title"
              className="form-control"
              placeholder="e.g., Ethylene Oxide Reactor Loop HAZOP"
              value={form.title}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="facility_name">Facility / Process Unit Name *</label>
            <input
              id="facility_name"
              name="facility_name"
              className="form-control"
              placeholder="e.g., Unit 200 - Catalytic Oxidation Reactor Section"
              value={form.facility_name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="date">Study Date *</label>
            <input
              id="date"
              name="date"
              type="date"
              className="form-control"
              value={form.date}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="team_members">HAZOP Team Members & Roles</label>
            <textarea
              id="team_members"
              name="team_members"
              rows="3"
              className="form-control"
              placeholder="e.g., K. Deepak Reddy (Process Engineer), S. Nair (HAZOP Chairman), M. Rao (Instrumentation & Control)"
              value={form.team_members}
              onChange={handleChange}
            />
          </div>

          <div className="btn-group">
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Creating Study...' : 'Save & Open Study'}
            </button>
            <Link to="/" className="btn">
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}