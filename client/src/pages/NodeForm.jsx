import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';

const DEFAULT_EQUIPMENT = [
  'Storage tank',
  'Reactor',
  'Heat exchanger',
  'Pipeline',
  'Pump',
  'Distillation column',
  'Other',
];

export default function NodeForm() {
  const { studyId, nodeId } = useParams();
  const isEdit = Boolean(nodeId);
  const navigate = useNavigate();

  const [equipmentTypes, setEquipmentTypes] = useState(DEFAULT_EQUIPMENT);
  const [form, setForm] = useState({
    name: '',
    equipment_type: 'Reactor',
    design_intent: '',
    operating_conditions: '',
    notes: '',
  });
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function init() {
      try {
        const cfg = await api.getConfig();
        if (cfg.equipmentTypes) {
          setEquipmentTypes(cfg.equipmentTypes);
        }
        if (isEdit) {
          const node = await api.getNode(nodeId);
          setForm({
            name: node.name || '',
            equipment_type: node.equipment_type || 'Other',
            design_intent: node.design_intent || '',
            operating_conditions: node.operating_conditions || '',
            notes: node.notes || '',
          });
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [isEdit, nodeId]);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.name.trim() || !form.design_intent.trim()) {
      setError('Node name and design intent are required.');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      if (isEdit) {
        await api.updateNode(nodeId, form);
        navigate(`/studies/${studyId}`);
      } else {
        const created = await api.createNode(studyId, form);
        navigate(`/nodes/${created.id}`);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <div className="card">Loading node details...</div>;

  return (
    <div>
      <div className="breadcrumbs">
        <Link to="/">Studies</Link>
        <span>/</span>
        <Link to={`/studies/${studyId}`}>Study</Link>
        <span>/</span>
        <span>{isEdit ? 'Edit Node' : 'Add Node'}</span>
      </div>

      <div className="page-header">
        <div>
          <h1 className="page-title">
            {isEdit ? 'Edit Process Node' : 'Add Process Node'}
          </h1>
          <p className="page-subtitle">
            Specify the equipment unit, design intent, operating envelope, and hazardous chemicals
          </p>
        </div>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="card" style={{ maxWidth: '760px' }}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="name">Node Name & Tag *</label>
            <input
              id="name"
              name="name"
              className="form-control"
              placeholder="e.g., Continuous Stirred-Tank Reactor R-201"
              value={form.name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="equipment_type">Equipment Type *</label>
            <select
              id="equipment_type"
              name="equipment_type"
              className="form-control"
              value={form.equipment_type}
              onChange={handleChange}
            >
              {equipmentTypes.map((eq) => (
                <option key={eq} value={eq}>
                  {eq}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="design_intent">Design Intent *</label>
            <input
              id="design_intent"
              name="design_intent"
              className="form-control"
              placeholder="e.g., Maintain exothermic esterification at 85 °C and 3.5 bar(g) with continuous cooling"
              value={form.design_intent}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="operating_conditions">
              Operating Conditions & Chemicals Handled
            </label>
            <textarea
              id="operating_conditions"
              name="operating_conditions"
              rows="3"
              className="form-control"
              placeholder="e.g., Reactants: Methanol, Acetic Acid, H2SO4 catalyst; Normal Pressure: 3.5 bar(g); Design Pressure: 6.0 bar(g); Normal Temp: 85 °C; Cooling jacket water at 25 °C."
              value={form.operating_conditions}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="notes">Existing Safeguards / P&amp;ID Notes</label>
            <textarea
              id="notes"
              name="notes"
              rows="2"
              className="form-control"
              placeholder="e.g., Equipped with rupture disc RD-201 at 5.5 bar(g), temperature controller TIC-201, and agitator current monitor."
              value={form.notes}
              onChange={handleChange}
            />
          </div>

          <div className="btn-group">
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : isEdit ? 'Update Node' : 'Save & Open Node'}
            </button>
            <Link to={`/studies/${studyId}`} className="btn">
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}