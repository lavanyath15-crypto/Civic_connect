import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../../services/api';
import { FormError } from '../auth/AuthShell';
import Dialog from '../../components/Dialog';
import { capitalize, formatDate } from '../../utils/complaints';

export default function DepartmentsAdmin() {
  const [departments, setDepartments] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => api('/admin/departments').then(res => setDepartments(res.data)).catch(err => setError(err.message)), []);
  useEffect(() => { load(); }, [load]);

  async function removeOfficer() {
    setBusy(true);
    setError('');
    try {
      const res = await api(`/admin/departments/${removing.id}/remove-officer`, { method: 'POST' });
      setNotice(res.message);
      setRemoving(null);
      await load();
    } catch (err) {
      setError(err.message);
      setRemoving(null);
    } finally {
      setBusy(false);
    }
  }

  return <div className="stack">
    {notice && <div className="alert alert-success form-alert" role="status">{notice}</div>}
    <FormError message={error} />
    {!departments && !error && <p className="muted" role="status">Loading departments…</p>}
    {departments && <div className="dept-grid">
      {departments.map(d => <section key={d.id} className="panel dept-card" aria-labelledby={'dept-' + d.id}>
        <h2 id={'dept-' + d.id} className="panel-title">{d.name}</h2>
        <dl className="facts">
          <dt>Category</dt><dd>{capitalize(d.category)}</dd>
          <dt>Officer</dt><dd>{d.officer ? `${d.officer.name} (since ${formatDate(d.officer.since)})` : 'Vacant — a new officer can register for this department'}</dd>
          <dt>Routed</dt><dd>{d.routedComplaints} approved complaint{d.routedComplaints === 1 ? '' : 's'}</dd>
          {d.previousOfficers.length > 0 && <><dt>Previous</dt><dd>{d.previousOfficers.map(p => `${p.name} (removed ${formatDate(p.removedAt)})`).join(', ')}</dd></>}
        </dl>
        {d.officer && <button type="button" className="btn-civic btn-danger-civic" onClick={() => setRemoving(d)}>Remove officer</button>}
      </section>)}
    </div>}
    <Dialog open={Boolean(removing)} title={`Remove ${removing?.officer?.name || ''}?`} onClose={() => setRemoving(null)}>
      <p className="muted">They will stop being the officer of {removing?.name}. Their account becomes a citizen account with the same login, and their notes stay on record. Another person can then register as this department’s officer.</p>
      <div className="form-actions">
        <button type="button" className="btn-civic btn-danger-civic" onClick={removeOfficer} disabled={busy}>{busy ? 'Removing…' : 'Remove officer'}</button>
        <button type="button" className="btn-civic btn-ghost-civic" onClick={() => setRemoving(null)}>Cancel</button>
      </div>
    </Dialog>
  </div>;
}
