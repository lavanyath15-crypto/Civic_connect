import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { FormError } from '../auth/AuthShell';

// Government Admin: send an approved complaint to a department, or move it to another one.
export default function RoutePanel({ complaint, onRouted }) {
  const [departments, setDepartments] = useState([]);
  const [departmentId, setDepartmentId] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { api('/departments').then(res => setDepartments(res.data)).catch(err => setError(err.message)); }, []);
  const current = complaint.department?.id;

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { data } = await api(`/admin/complaints/${complaint.id}/route`, { method: 'POST', body: { departmentId } });
      setDepartmentId('');
      onRouted(data, `Routed to ${data.department.name}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return <section className={'panel' + (current ? '' : ' review-panel')} aria-labelledby="route-heading">
    <h2 id="route-heading" className="panel-title">{current ? 'Re-route to another department' : 'This complaint needs routing'}</h2>
    {!current && <p className="muted">No department matches its category. Choose the department that should review it.</p>}
    <form onSubmit={submit} className="inline-form">
      <FormError message={error} />
      <label className="form-label" htmlFor="route-department">Department</label>
      <div className="inline-row">
        <select id="route-department" className="form-select" value={departmentId} onChange={e => setDepartmentId(e.target.value)} required>
          <option value="">Choose a department</option>
          {departments.filter(d => d.id !== current).map(d => <option key={d.id} value={d.id}>{d.name}{d.hasOfficer ? '' : ' (no officer yet)'}</option>)}
        </select>
        <button className="btn-civic btn-primary-civic" disabled={busy}>{busy ? 'Routing…' : current ? 'Re-route' : 'Route'}</button>
      </div>
    </form>
  </section>;
}
