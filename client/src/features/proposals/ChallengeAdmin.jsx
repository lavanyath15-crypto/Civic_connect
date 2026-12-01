import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { api } from '../../services/api';
import { FormError } from '../auth/AuthShell';
import Dialog from '../../components/Dialog';
import { UniversityPicker } from './ChallengePanel';
import { ProposalBadge, Version, VersionHistory, challengeState, hoursLeft, localInput, toIso } from './proposalParts';
import { formatDate } from '../../utils/complaints';
import { CompletionHistory, VerifyPanel } from './Completion';

function ProposalCard({ proposal, onChanged, onSelect }) {
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function requestChanges(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api(`/admin/proposals/${proposal.id}/request-changes`, { method: 'POST', body: { note } });
      setAsking(false);
      setNote('');
      onChanged('Change request sent to ' + proposal.university.name + '.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return <section className="panel proposal-card" aria-label={'Proposal from ' + proposal.university.name}>
    <div className="panel-head">
      <h2 className="panel-title">{proposal.university.name}</h2>
      <ProposalBadge status={proposal.status} />
    </div>
    <Version version={proposal.latest} label={`Latest · version ${proposal.latest.number}`} />
    {proposal.changeRequest && <p className="notice">You asked: {proposal.changeRequest.note}</p>}
    {proposal.status === 'selected' && <p className="notice">Selected {formatDate(proposal.selectedAt, true)} · must accept by {formatDate(proposal.acceptBy, true)} ({hoursLeft(proposal.acceptBy)})</p>}
    {proposal.status === 'declined' && <p className="notice notice-warn">Declined{proposal.declineReason ? ': ' + proposal.declineReason : ''}</p>}
    <VersionHistory versions={proposal.versions} />
    <FormError message={error} />
    {(proposal.canSelect || proposal.canRequestChanges) && !asking && <div className="form-actions">
      {proposal.canSelect && <button type="button" className="btn-civic btn-primary-civic" onClick={() => onSelect(proposal)}>Select this proposal</button>}
      {proposal.canRequestChanges && <button type="button" className="btn-civic btn-ghost-civic" onClick={() => setAsking(true)}>Request changes</button>}
    </div>}
    {asking && <form onSubmit={requestChanges} className="resubmit-form">
      <div className="field">
        <label className="form-label" htmlFor={'note-' + proposal.id}>What should they change?</label>
        <textarea id={'note-' + proposal.id} className="form-control" rows={3} value={note} onChange={e => setNote(e.target.value)} required minLength={3} maxLength={1000} />
      </div>
      <div className="form-actions">
        <button className="btn-civic btn-primary-civic" disabled={busy}>{busy ? 'Sending…' : 'Send request'}</button>
        <button type="button" className="btn-civic btn-ghost-civic" onClick={() => setAsking(false)}>Cancel</button>
      </div>
    </form>}
  </section>;
}

export default function ChallengeAdmin() {
  const { id } = useParams();
  const { state } = useLocation();
  const [data, setData] = useState(null);
  const [universities, setUniversities] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(state?.notice || '');
  const [deadline, setDeadline] = useState('');
  const [inviting, setInviting] = useState([]);
  const [selecting, setSelecting] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api('/admin/challenges/' + id).then(res => { setData(res.data); setDeadline(localInput(res.data.challenge.deadline)); }).catch(err => setError(err.message)), [id]);
  useEffect(() => { load(); api('/universities').then(res => setUniversities(res.data)).catch(() => {}); }, [load]);

  async function run(action, message) {
    setBusy(true);
    setError('');
    try {
      const res = await action();
      if (res?.data?.challenge) setData(res.data);
      else await load();
      setNotice(message);
      window.scrollTo({ top: 0 });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (!data) return error ? <div className="panel narrow"><FormError message={error} /><Link to="/admin/challenges">Back to challenges</Link></div> : <p className="muted" role="status">Loading challenge…</p>;
  const { challenge, proposals } = data;
  const status = challengeState(challenge);
  const open = challenge.status === 'open';

  return <div className="stack">
    {notice && <div className="alert alert-success form-alert" role="status">{notice}</div>}
    <FormError message={error} />
    <section className="panel">
      <div className="details-head"><span className={'status-badge tone-' + status.tone}>{status.label}</span></div>
      <h2 className="details-title"><Link to={'/complaints/' + challenge.complaint.id}>{challenge.complaint.title}</Link></h2>
      <dl className="facts">
        <dt>Requirements</dt><dd className="description">{challenge.requirements}</dd>
        <dt>Deadline</dt><dd>{formatDate(challenge.deadline, true)}{challenge.deadlinePassed ? ' (passed)' : ''}</dd>
        <dt>Invited</dt><dd>{challenge.invited.map(u => u.name).join(', ')}</dd>
      </dl>
      {open && <div className="admin-tools">
        <form className="inline-row" onSubmit={e => { e.preventDefault(); run(() => api(`/admin/challenges/${id}/deadline`, { method: 'PATCH', body: { deadline: toIso(deadline) } }), 'Deadline extended.'); }}>
          <label className="form-label mb-0" htmlFor="new-deadline">Extend deadline to</label>
          <input id="new-deadline" type="datetime-local" className="form-control narrow-input" value={deadline} onChange={e => setDeadline(e.target.value)} required />
          <button className="btn-civic btn-ghost-civic" disabled={busy}>Extend</button>
        </form>
        <form onSubmit={e => { e.preventDefault(); run(() => api(`/admin/challenges/${id}/invite`, { method: 'POST', body: { universityIds: inviting } }).then(r => { setInviting([]); return r; }), 'Invitations sent.'); }}>
          <UniversityPicker universities={universities} chosen={inviting} setChosen={setInviting} exclude={challenge.invited.map(u => u.id)} />
          {universities.length > challenge.invited.length && <button className="btn-civic btn-ghost-civic" disabled={busy || !inviting.length}>Invite selected</button>}
        </form>
      </div>}
    </section>
    {challenge.completions.length > 0 && <section className={'panel' + (challenge.status === 'completed' ? ' review-panel' : '')} aria-labelledby="completion-heading">
      <h2 id="completion-heading" className="panel-title">{challenge.status === 'completed' ? 'Marked complete — please verify' : 'Completion'}</h2>
      {challenge.status === 'completed' && <VerifyPanel challengeId={challenge.id} onDone={(next, message) => { setData(next); setNotice(message); window.scrollTo({ top: 0 }); }} />}
      <CompletionHistory completions={challenge.completions} />
    </section>}
    {proposals.length === 0 && <section className="panel empty-state"><h2 className="panel-title">No proposals yet</h2><p className="muted mb-0">Invited universities can submit until the deadline.</p></section>}
    {proposals.map(p => <ProposalCard key={p.id} proposal={p} onChanged={message => { load(); setNotice(message); }} onSelect={setSelecting} />)}
    <Dialog open={Boolean(selecting)} title={`Select ${selecting?.university.name}'s proposal?`} onClose={() => setSelecting(null)}>
      <p className="muted">{selecting?.university.name} will have 24 hours to accept. Until it answers or the time runs out, no other proposal can be selected. This is your decision; nothing is chosen automatically.</p>
      <div className="form-actions">
        <button type="button" className="btn-civic btn-primary-civic" disabled={busy} onClick={() => { const p = selecting; setSelecting(null); run(() => api(`/admin/proposals/${p.id}/select`, { method: 'POST' }), `${p.university.name} was selected and has 24 hours to accept.`); }}>Select proposal</button>
        <button type="button" className="btn-civic btn-ghost-civic" onClick={() => setSelecting(null)}>Cancel</button>
      </div>
    </Dialog>
  </div>;
}
