import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { api } from '../../services/api';
import { FormError } from '../auth/AuthShell';
import Dialog from '../../components/Dialog';
import { ProposalBadge, SinglePhoto, Version, VersionHistory, challengeState, hoursLeft } from './proposalParts';
import { CompletionHistory, MarkCompleteForm } from './Completion';
import { capitalize, formatDate } from '../../utils/complaints';

// Used for both the first submission and later revisions.
function ProposalForm({ challengeId, proposal, onSaved }) {
  const revising = Boolean(proposal);
  const [title, setTitle] = useState(proposal?.latest.title || '');
  const [summary, setSummary] = useState(proposal?.latest.summary || '');
  const [photo, setPhoto] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    if (!revising && !photo) return setError('Add one photo');
    const body = new FormData();
    if (!revising) body.append('challengeId', challengeId);
    body.append('title', title);
    body.append('summary', summary);
    if (photo) body.append('image', photo);
    setBusy(true);
    setError('');
    try {
      await api(revising ? `/proposals/${proposal.id}/revise` : '/proposals', { method: 'POST', body });
      onSaved(revising ? 'Your revised proposal was submitted as a new version.' : 'Your proposal was submitted.');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  return <form onSubmit={submit}>
    <FormError message={error} />
    <div className="field">
      <label className="form-label" htmlFor="pr-title">Proposal title</label>
      <input id="pr-title" className="form-control" value={title} onChange={e => setTitle(e.target.value)} required minLength={3} maxLength={150} />
    </div>
    <div className="field">
      <label className="form-label" htmlFor="pr-summary">Summary of your plan</label>
      <textarea id="pr-summary" className="form-control" rows={5} value={summary} onChange={e => setSummary(e.target.value)} required minLength={10} maxLength={3000} />
    </div>
    <SinglePhoto file={photo} setFile={setPhoto} setError={setError} required={!revising} />
    <button className="btn-civic btn-primary-civic" disabled={busy}>{busy ? 'Submitting…' : revising ? 'Submit revision' : 'Submit proposal'}</button>
  </form>;
}

export default function UniversityChallenge() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [revising, setRevising] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => api('/universities/mine/challenges/' + id).then(res => setData(res.data)).catch(err => setError(err.message)), [id]);
  useEffect(() => { load(); }, [load]);

  function saved(message) {
    setRevising(false);
    setNotice(message);
    load();
    window.scrollTo({ top: 0 });
  }

  async function respond(accept) {
    setBusy(true);
    setError('');
    try {
      await api(`/proposals/${data.proposal.id}/${accept ? 'accept' : 'decline'}`, { method: 'POST', body: accept ? {} : { reason } });
      setDialog(null);
      saved(accept ? 'You accepted the project assignment.' : 'You declined the selection.');
    } catch (err) {
      setDialog(null);
      setError(err.message);
      load();
    } finally {
      setBusy(false);
    }
  }

  if (!data) return error ? <div className="panel narrow"><FormError message={error} /><Link to="/dashboard">Back to dashboard</Link></div> : <p className="muted" role="status">Loading invitation…</p>;
  const { challenge, proposal } = data;
  const state = challengeState(challenge);
  const canSubmit = !proposal && challenge.status === 'open' && !challenge.deadlinePassed;

  return <div className="stack">
    {notice && <div className="alert alert-success form-alert" role="status">{notice}</div>}
    <FormError message={error} />
    <section className="panel">
      <div className="details-head"><span className={'status-badge tone-' + state.tone}>{state.label}</span></div>
      <h2 className="details-title">{challenge.complaint.title}</h2>
      <dl className="facts">
        <dt>Category</dt><dd>{capitalize(challenge.complaint.category)}</dd>
        <dt>Area</dt><dd>{challenge.complaint.publicArea}</dd>
        <dt>Requirements</dt><dd className="description">{challenge.requirements}</dd>
        <dt>Deadline</dt><dd>{formatDate(challenge.deadline, true)}{challenge.deadlinePassed ? ' (passed)' : ''}</dd>
      </dl>
      <Link to={'/complaints/' + challenge.complaint.id}>View the full complaint and photos</Link>
    </section>

    {canSubmit && <section className="panel" aria-labelledby="new-proposal">
      <h2 id="new-proposal" className="panel-title">Submit your proposal</h2>
      <ProposalForm challengeId={challenge.id} onSaved={saved} />
    </section>}
    {!proposal && !canSubmit && <section className="panel"><p className="muted mb-0">Proposals can no longer be submitted for this invitation.</p></section>}

    {proposal && <section className="panel" aria-labelledby="my-proposal">
      <div className="panel-head">
        <h2 id="my-proposal" className="panel-title">Your proposal</h2>
        <ProposalBadge status={proposal.status} />
      </div>
      {proposal.changeRequest && <p className="notice"><strong>The Government Admin asks for changes:</strong> {proposal.changeRequest.note}</p>}
      {proposal.canRespond && <div className="notice">
        <strong>Your proposal was selected.</strong> Accept by {formatDate(proposal.acceptBy, true)} ({hoursLeft(proposal.acceptBy)}). If you decline or the time runs out, another university may be selected.
        <div className="form-actions">
          <button type="button" className="btn-civic btn-primary-civic" onClick={() => setDialog('accept')}>Accept</button>
          <button type="button" className="btn-civic btn-danger-civic" onClick={() => setDialog('decline')}>Decline</button>
        </div>
      </div>}
      {proposal.status === 'accepted' && <p className="notice">You accepted on {formatDate(proposal.respondedAt, true)}. When the work is finished, mark it as complete below.</p>}
      {proposal.status === 'expired' && <p className="notice notice-warn">The 24 hours to accept passed without an answer.</p>}
      <Version version={proposal.latest} label={`Latest · version ${proposal.latest.number}`} />
      <VersionHistory versions={proposal.versions} />
      {proposal.canRevise && !revising && <button type="button" className="btn-civic btn-ghost-civic" onClick={() => setRevising(true)}>Revise proposal</button>}
      {revising && <div className="revise-box">
        <h3 className="panel-title">Revise your proposal</h3>
        <p className="muted small">Your revision is saved as a new version; earlier versions are kept.</p>
        <ProposalForm proposal={proposal} onSaved={saved} />
        <button type="button" className="btn-civic btn-ghost-civic mt-3" onClick={() => setRevising(false)}>Cancel</button>
      </div>}
    </section>}

    {challenge.completions && <section className="panel" aria-labelledby="completion-heading">
      <h2 id="completion-heading" className="panel-title">Completion</h2>
      {challenge.status === 'verified' && <p className="notice">The Government Admin verified your work and the complaint is resolved.</p>}
      {challenge.status === 'completed' && <p className="muted">Waiting for the Government Admin to verify your work.</p>}
      <CompletionHistory completions={challenge.completions} />
      {challenge.canMarkComplete && <>
        <p className="muted">When the work is finished, add one photo and a short note. The Government Admin verifies it before the complaint is resolved.</p>
        <MarkCompleteForm challengeId={challenge.id} onDone={saved} />
      </>}
    </section>}

    <Dialog open={dialog === 'accept'} title="Accept this project?" onClose={() => setDialog(null)}>
      <p className="muted">Your university commits to delivering this solution. This cannot be undone here.</p>
      <div className="form-actions">
        <button type="button" className="btn-civic btn-primary-civic" disabled={busy} onClick={() => respond(true)}>{busy ? 'Accepting…' : 'Accept'}</button>
        <button type="button" className="btn-civic btn-ghost-civic" onClick={() => setDialog(null)}>Cancel</button>
      </div>
    </Dialog>
    <Dialog open={dialog === 'decline'} title="Decline the selection?" onClose={() => setDialog(null)}>
      <p className="muted">The Government Admin may then select another university.</p>
      <div className="field">
        <label className="form-label" htmlFor="decline-reason">Reason (optional)</label>
        <input id="decline-reason" className="form-control" value={reason} onChange={e => setReason(e.target.value)} maxLength={500} />
      </div>
      <div className="form-actions">
        <button type="button" className="btn-civic btn-danger-civic" disabled={busy} onClick={() => respond(false)}>{busy ? 'Declining…' : 'Decline'}</button>
        <button type="button" className="btn-civic btn-ghost-civic" onClick={() => setDialog(null)}>Cancel</button>
      </div>
    </Dialog>
  </div>;
}
