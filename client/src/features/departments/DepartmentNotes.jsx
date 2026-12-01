import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { FormError } from '../auth/AuthShell';
import { formatDate } from '../../utils/complaints';

// Internal notes: visible to the Government Admin and the assigned department's officer only.
export default function DepartmentNotes({ complaint }) {
  const [notes, setNotes] = useState(null);
  const [form, setForm] = useState({ observation: '', recommendation: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const path = `/complaints/${complaint.id}/notes`;
  useEffect(() => { api(path).then(res => setNotes(res.data)).catch(err => setError(err.message)); }, [path]);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      setNotes((await api(path, { method: 'POST', body: form })).data);
      setForm({ observation: '', recommendation: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return <section className="panel" aria-labelledby="notes-heading">
    <div className="panel-head">
      <h2 id="notes-heading" className="panel-title">Department notes</h2>
      <span className="muted small">Visible to the Government Admin and the assigned officer only</span>
    </div>
    {!notes && !error && <p className="muted" role="status">Loading notes…</p>}
    {notes?.length === 0 && <p className="muted">No observations have been recorded yet.</p>}
    {notes?.length > 0 && <ol className="notes">
      {notes.map(n => <li key={n.id} className="note">
        <div className="muted small">{n.author} · {n.department} · {formatDate(n.createdAt, true)}</div>
        <dl className="facts note-facts">
          <dt>Observation</dt><dd>{n.observation}</dd>
          <dt>Recommended action</dt><dd>{n.recommendation}</dd>
        </dl>
      </li>)}
    </ol>}
    {complaint.canAddNote && <form onSubmit={submit} className="note-form">
      <h3 className="panel-title">Add a note</h3>
      <FormError message={error} />
      <div className="field">
        <label className="form-label" htmlFor="note-observation">Observation</label>
        <textarea id="note-observation" className="form-control" rows={3} value={form.observation} onChange={e => setForm({ ...form, observation: e.target.value })} required minLength={3} maxLength={2000} placeholder="What did you find on site or in the evidence?" />
      </div>
      <div className="field">
        <label className="form-label" htmlFor="note-recommendation">Recommended action</label>
        <textarea id="note-recommendation" className="form-control" rows={3} value={form.recommendation} onChange={e => setForm({ ...form, recommendation: e.target.value })} required minLength={3} maxLength={2000} placeholder="What should be done next?" />
      </div>
      <p className="muted small">Notes cannot be edited or deleted after saving.</p>
      <button className="btn-civic btn-primary-civic" disabled={busy}>{busy ? 'Saving…' : 'Save note'}</button>
    </form>}
    {!complaint.canAddNote && error && <FormError message={error} />}
  </section>;
}
