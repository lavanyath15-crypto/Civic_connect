import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { api } from '../../services/api';
import { FormError } from '../auth/AuthShell';
import { challengeState, localInput, toIso } from './proposalParts';
import { formatDate } from '../../utils/complaints';

export function UniversityPicker({ universities, chosen, setChosen, exclude = [] }) {
  const options = universities.filter(u => !exclude.includes(u.id));
  if (!options.length) return <p className="muted">No other universities have registered yet.</p>;
  return <fieldset className="field">
    <legend className="form-label">Universities to invite</legend>
    <div className="check-list">
      {options.map(u => <label key={u.id} className="check-item">
        <input type="checkbox" className="form-check-input" checked={chosen.includes(u.id)} onChange={e => setChosen(e.target.checked ? [...chosen, u.id] : chosen.filter(id => id !== u.id))} />
        {u.name}
      </label>)}
    </div>
  </fieldset>;
}

// Government Admin, on an approved complaint: open it to universities or jump to its challenge.
export default function ChallengePanel({ complaint }) {
  const navigate = useNavigate();
  const [existing, setExisting] = useState(undefined);
  const [universities, setUniversities] = useState([]);
  const [form, setForm] = useState({ requirements: '', deadline: localInput(Date.now() + 7 * 86400000) });
  const [chosen, setChosen] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api('/admin/challenges?complaint=' + complaint.id).then(res => setExisting(res.data[0] || null)).catch(err => setError(err.message));
    api('/universities').then(res => setUniversities(res.data)).catch(err => setError(err.message));
  }, [complaint.id]);

  async function submit(event) {
    event.preventDefault();
    if (!chosen.length) return setError('Choose at least one university');
    setBusy(true);
    setError('');
    try {
      const { data } = await api('/admin/challenges', { method: 'POST', body: { complaintId: complaint.id, requirements: form.requirements, deadline: toIso(form.deadline), universityIds: chosen } });
      navigate('/admin/challenges/' + data.id, { state: { notice: 'Invitations sent. Universities can now submit proposals.' } });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  if (existing === undefined) return null;
  if (existing) {
    const state = challengeState(existing);
    return <section className="panel" aria-labelledby="challenge-heading">
      <div className="panel-head">
        <h2 id="challenge-heading" className="panel-title">University proposals</h2>
        <span className={'status-badge tone-' + state.tone}>{state.label}</span>
      </div>
      <p className="muted">{existing.invited.length} universit{existing.invited.length === 1 ? 'y' : 'ies'} invited · {existing.proposalCount} proposal{existing.proposalCount === 1 ? '' : 's'} · deadline {formatDate(existing.deadline, true)}</p>
      <Link className="btn-civic btn-primary-civic" to={'/admin/challenges/' + existing.id}>Open proposals</Link>
    </section>;
  }
  return <section className="panel" aria-labelledby="challenge-heading">
    <h2 id="challenge-heading" className="panel-title">Open to universities</h2>
    <p className="muted">Invite universities to propose a solution. Each invited university can submit one proposal before the deadline.</p>
    <form onSubmit={submit}>
      <FormError message={error} />
      <div className="field">
        <label className="form-label" htmlFor="ch-req">Proposal requirements</label>
        <textarea id="ch-req" className="form-control" rows={3} value={form.requirements} onChange={e => setForm({ ...form, requirements: e.target.value })} required minLength={3} maxLength={2000} placeholder="What should proposals cover?" />
      </div>
      <div className="field">
        <label className="form-label" htmlFor="ch-deadline">Proposal deadline</label>
        <input id="ch-deadline" type="datetime-local" className="form-control narrow-input" value={form.deadline} onChange={e => setForm({ ...form, deadline: e.target.value })} required />
      </div>
      <UniversityPicker universities={universities} chosen={chosen} setChosen={setChosen} />
      <button className="btn-civic btn-primary-civic" disabled={busy || !universities.length}>{busy ? 'Sending…' : 'Send invitations'}</button>
    </form>
  </section>;
}
