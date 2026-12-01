import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { FormError } from '../auth/AuthShell';
import { SEVERITIES } from '../../utils/complaints';

const MODES = [
  { key: 'approve', label: 'Approve' },
  { key: 'clarification', label: 'Ask for clarification' },
  { key: 'reject', label: 'Reject' }
];

// Shown to the Government Admin while a complaint is waiting for review.
export default function ReviewPanel({ complaint, onDecided }) {
  const [mode, setMode] = useState('approve');
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ category: complaint.category, priority: complaint.suggestedPriority, publicSummary: '', publicArea: '', reason: '', question: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = field => event => setForm(current => ({ ...current, [field]: event.target.value }));

  useEffect(() => { api('/complaints/categories').then(res => setCategories(res.data)).catch(err => setError(err.message)); }, []);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    const body = mode === 'approve'
      ? { category: form.category, priority: form.priority, publicSummary: form.publicSummary, publicArea: form.publicArea }
      : mode === 'reject' ? { reason: form.reason } : { question: form.question };
    try {
      const { data } = await api(`/admin/complaints/${complaint.id}/${mode}`, { method: 'POST', body });
      onDecided(data, mode === 'approve' ? 'Approved and published.' : mode === 'reject' ? 'Rejected. The citizen can correct and resubmit it.' : 'Clarification requested from the citizen.');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return <section className="panel review-panel" aria-labelledby="review-heading">
    <h2 id="review-heading" className="panel-title">Review decision</h2>
    <div className="segmented" role="group" aria-label="Decision">
      {MODES.map(m => <button key={m.key} type="button" aria-pressed={mode === m.key} className={mode === m.key ? 'active' : ''} onClick={() => { setMode(m.key); setError(''); }}>{m.label}</button>)}
    </div>
    <form onSubmit={submit}>
      <FormError message={error} />
      {mode === 'approve' && <>
        <div className="field-row">
          <div className="field">
            <label className="form-label" htmlFor="rv-category">Confirmed category</label>
            <select id="rv-category" className="form-select" value={form.category} onChange={set('category')} required>
              {categories.map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
            </select>
          </div>
          <div className="field">
            <label className="form-label" htmlFor="rv-priority">Final priority</label>
            <select id="rv-priority" className="form-select" value={form.priority} onChange={set('priority')} required>
              {SEVERITIES.map(s => <option key={s.key} value={s.key}>{s.label}{s.key === complaint.suggestedPriority ? ' (suggested)' : ''}</option>)}
            </select>
            <small className="muted">Suggested from the citizen’s severity and the number of reporters.</small>
          </div>
        </div>
        <div className="field">
          <label className="form-label" htmlFor="rv-summary">Public summary</label>
          <textarea id="rv-summary" className="form-control" rows={3} value={form.publicSummary} onChange={set('publicSummary')} required minLength={3} maxLength={400} placeholder="What visitors who are not logged in will read" />
        </div>
        <div className="field">
          <label className="form-label" htmlFor="rv-area">General area</label>
          <input id="rv-area" className="form-control" value={form.publicArea} onChange={set('publicArea')} required minLength={3} maxLength={120} placeholder="e.g. College Road area, Pune — no house numbers" />
        </div>
      </>}
      {mode === 'reject' && <div className="field">
        <label className="form-label" htmlFor="rv-reason">Reason for rejection</label>
        <textarea id="rv-reason" className="form-control" rows={3} value={form.reason} onChange={set('reason')} required minLength={3} maxLength={1000} placeholder="The citizen sees this and can correct and resubmit." />
      </div>}
      {mode === 'clarification' && <div className="field">
        <label className="form-label" htmlFor="rv-question">Question for the citizen</label>
        <textarea id="rv-question" className="form-control" rows={3} value={form.question} onChange={set('question')} required minLength={3} maxLength={1000} placeholder="What do you need to know before deciding?" />
      </div>}
      <button className={'btn-civic ' + (mode === 'reject' ? 'btn-danger-civic' : 'btn-primary-civic')} disabled={busy}>
        {busy ? 'Saving…' : mode === 'approve' ? 'Approve and publish' : mode === 'reject' ? 'Reject complaint' : 'Send question'}
      </button>
    </form>
  </section>;
}
