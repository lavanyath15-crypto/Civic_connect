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

// On an approved complaint: the Government Admin, or the officer of the complaint's department,
// opens it to universities. Only the Government Admin compares proposals and selects one.
export default function ChallengePanel({ complaint, isAdmin }) {
  const navigate = useNavigate();
  const [existing, setExisting] = useState(undefined);
  const [universities, setUniversities] = useState([]);
  const [form, setForm] = useState({ requirements: '', deadline: localInput(Date.now() + 7 * 86400000) });
  const [chosen, setChosen] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => api('/challenges?complaint=' + complaint.id).then(res => setExisting(res.data[0] || null)).catch(err => setError(err.message));
  useEffect(() => {
    load();
    api('/universities').then(res => setUniversities(res.data)).catch(err => setError(err.message));
  }, [complaint.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function submit(event) {
    event.preventDefault();
    if (!chosen.length) return setError('Choose at least one university');
    setBusy(true);
    setError('');
    try {
      const { data } = await api('/challenges', { method: 'POST', body: { complaintId: complaint.id, requirements: form.requirements, deadline: toIso(form.deadline), universityIds: chosen } });
      if (isAdmin) return navigate('/admin/challenges/' + data.id, { state: { notice: 'Invitations sent. Universities can now submit proposals.' } });
      setNotice('Assigned. The chosen universities can now submit proposals; the Government Admin will select one.');
      setBusy(false);
      await load();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  if (existing === undefined) return null;
  if (existing) {
    const state = challengeState(existing);
    return <section className="panel" aria-labelledby="challenge-heading">
      {notice && <div className="alert alert-success form-alert" role="status">{notice}</div>}
      <div className="panel-head">
        <h2 id="challenge-heading" className="panel-title">University proposals</h2>
        <span className={'status-badge tone-' + state.tone}>{state.label}</span>
      </div>
      <p className="muted">{existing.invited.length} universit{existing.invited.length === 1 ? 'y' : 'ies'} invited · {existing.proposalCount} proposal{existing.proposalCount === 1 ? '' : 's'} · deadline {formatDate(existing.deadline, true)}</p>
      {isAdmin
        ? <Link className="btn-civic btn-primary-civic" to={'/admin/challenges/' + existing.id}>Open proposals</Link>
        : <>
          <p className="mb-1"><strong>Invited:</strong> {existing.invited.map(u => u.name).join(', ')}</p>
          <p className="muted small mb-0">The Government Admin compares the proposals and selects the university that does the work.</p>
        </>}
    </section>;
  }
  if (complaint.status !== 'approved') return null;
  return <section className="panel" aria-labelledby="challenge-heading">
    <h2 id="challenge-heading" className="panel-title">{isAdmin ? 'Open to universities' : 'Assign to a university'}</h2>
    <p className="muted">{isAdmin
      ? 'Invite universities to propose a solution. Each invited university can submit one proposal before the deadline.'
      : 'Choose the universities that should propose a solution. Each can submit one proposal before the deadline; the Government Admin then selects one.'}</p>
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
      <button className="btn-civic btn-primary-civic" disabled={busy || !universities.length}>{busy ? 'Sending…' : isAdmin ? 'Send invitations' : 'Assign to universities'}</button>
    </form>
  </section>;
}
