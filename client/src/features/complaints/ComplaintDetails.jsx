import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import ReviewPanel from '../admin/ReviewPanel';
import RoutePanel from '../departments/RoutePanel';
import DepartmentNotes from '../departments/DepartmentNotes';
import ChallengePanel from '../proposals/ChallengePanel';
import { FormError } from '../auth/AuthShell';
import AuthImage from '../../components/AuthImage';
import Dialog from '../../components/Dialog';
import LocationPicker from '../maps/LocationPicker';
import StatusBadge from './StatusBadge';
import { capitalize, formatDate } from '../../utils/complaints';

function WithdrawDialog({ open, onClose, onDone, id }) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    try {
      onDone((await api(`/complaints/${id}/withdraw`, { method: 'POST', body: { reason } })).data);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return <Dialog open={open} title="Withdraw this complaint?" onClose={onClose}>
    <form onSubmit={submit}>
      <p className="muted">It will stop being reviewed and cannot be edited afterwards. No approval is needed.</p>
      <FormError message={error} />
      <div className="field">
        <label className="form-label" htmlFor="reason">Reason (one line)</label>
        <input id="reason" className="form-control" value={reason} onChange={e => setReason(e.target.value)} required minLength={3} maxLength={150} autoFocus />
      </div>
      <div className="form-actions">
        <button className="btn-civic btn-primary-civic" disabled={busy}>{busy ? 'Withdrawing…' : 'Withdraw complaint'}</button>
        <button type="button" className="btn-civic btn-ghost-civic" onClick={onClose}>Keep it</button>
      </div>
    </form>
  </Dialog>;
}

function DeleteDialog({ open, onClose, onDone, id }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function remove() {
    setBusy(true);
    try {
      await api('/complaints/' + id, { method: 'DELETE' });
      onDone();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  return <Dialog open={open} title="Delete this complaint?" onClose={onClose}>
    <p className="muted">It will disappear from your complaints. A record is kept privately for audit purposes.</p>
    <FormError message={error} />
    <div className="form-actions">
      <button type="button" className="btn-civic btn-danger-civic" onClick={remove} disabled={busy}>{busy ? 'Deleting…' : 'Delete complaint'}</button>
      <button type="button" className="btn-civic btn-ghost-civic" onClick={onClose}>Cancel</button>
    </div>
  </Dialog>;
}

const HISTORY_LABEL = {
  submitted: 'Submitted',
  approved: 'Approved by the Government Admin',
  rejected: 'Rejected',
  clarification_requested: 'Clarification requested',
  resubmitted: 'Resubmitted for review',
  withdrawn: 'Withdrawn',
  routed: 'Routed to a department',
  resolved: 'Resolved by the Government Admin'
};

function History({ history }) {
  return <ol className="timeline">
    {[...history].reverse().map((h, i) => <li key={i}>
      <strong>{HISTORY_LABEL[h.action]}</strong> <span className="muted">· {formatDate(h.at, true)}</span>
      {h.note && <p className="timeline-note">{h.note}</p>}
    </li>)}
  </ol>;
}

// The reporter answers a clarification (message required) or resubmits a corrected, rejected complaint.
function ResubmitForm({ complaint, onDone }) {
  const needsAnswer = complaint.status === 'clarification_requested';
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    try {
      onDone((await api(`/complaints/${complaint.id}/resubmit`, { method: 'POST', body: message ? { message } : {} })).data);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  return <form onSubmit={submit} className="resubmit-form">
    <FormError message={error} />
    <div className="field">
      <label className="form-label" htmlFor="resubmit-message">{needsAnswer ? 'Your answer' : 'Note for the reviewer (optional)'}</label>
      <textarea id="resubmit-message" className="form-control" rows={3} value={message} onChange={e => setMessage(e.target.value)} required={needsAnswer} maxLength={1000} />
    </div>
    <p className="muted small">Edit the complaint first if something needs correcting. Sending starts a new 72-hour review period.</p>
    <button className="btn-civic btn-primary-civic" disabled={busy}>{busy ? 'Sending…' : needsAnswer ? 'Send answer and resubmit' : 'Resubmit for review'}</button>
  </form>;
}

export default function ComplaintDetails() {
  const { user } = useAuth();
  const { id } = useParams();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [complaint, setComplaint] = useState(null);
  const [error, setError] = useState('');
  const [dialog, setDialog] = useState(null);
  const [notice, setNotice] = useState(state?.notice || '');

  const load = useCallback(() => api('/complaints/' + id).then(res => setComplaint(res.data)).catch(err => setError(err.message)), [id]);
  useEffect(() => { load(); }, [load]);

  const isAdmin = user.role === 'government_admin';
  const backLink = isAdmin ? <Link to="/admin/complaints">Back to the review queue</Link> : user.role === 'citizen' ? <Link to="/complaints">Back to my complaints</Link> : <Link to="/dashboard">Back to dashboard</Link>;
  if (error) return <div className="panel narrow"><FormError message={error} />{backLink}</div>;
  if (!complaint) return <p className="muted" role="status">Loading complaint…</p>;
  const c = complaint;
  const insider = Boolean(c.history);
  const latestNote = action => [...(c.history || [])].reverse().find(h => h.action === action)?.note;

  return <div className="details">
    {notice && <div className="alert alert-success form-alert" role="status">{notice}</div>}
    <section className="panel">
      <div className="details-head">
        <StatusBadge status={c.status} />
        <span className="muted">Submitted {formatDate(c.createdAt, true)}</span>
      </div>
      <h2 className="details-title">{c.title}</h2>
      <dl className="facts facts-inline">
        <dt>Category</dt><dd>{capitalize(c.category)}</dd>
        <dt>Severity</dt><dd>{capitalize(c.severity)}</dd>
        {c.priority && <><dt>Priority</dt><dd>{capitalize(c.priority)}</dd></>}
        {c.status === 'approved' && <><dt>Department</dt><dd>{c.department ? c.department.name : 'Not routed yet'}</dd></>}
        {c.address ? <><dt>Address</dt><dd>{c.address}</dd></> : c.publicArea && <><dt>Area</dt><dd>{c.publicArea}</dd></>}
        {c.status === 'pending_review' && insider && <><dt>Review due by</dt><dd>{formatDate(c.reviewDueAt, true)}{c.overdue ? ' (overdue)' : ''}</dd></>}
        {c.reporter && <><dt>Reported by</dt><dd>{c.reporter.name}{c.anonymous ? ' (anonymous to other users)' : ''}</dd></>}
        {c.isOwner && c.anonymous && <><dt>Identity</dt><dd>Anonymous to other users</dd></>}
      </dl>
      <p className="description">{c.description}</p>
      {c.publicSummary && <div className="notice"><strong>Public summary</strong>{c.publicArea ? ` · ${c.publicArea}` : ''}<br />{c.publicSummary}</div>}
      {c.overdue && <p className="notice notice-warn">This review has taken longer than 72 hours. The complaint stays pending and is never approved automatically.</p>}
      {c.status === 'withdrawn' && <p className="notice">Withdrawn: {c.withdrawalReason}</p>}
      {c.status === 'rejected' && insider && <p className="notice notice-warn"><strong>Rejected:</strong> {latestNote('rejected')}</p>}
      {c.status === 'clarification_requested' && insider && <p className="notice"><strong>The Government Admin asks:</strong> {latestNote('clarification_requested')}</p>}
      {(c.canEdit || c.canWithdraw || c.canDelete) && <div className="form-actions">
        {c.canEdit && <Link className="btn-civic btn-ghost-civic" to={`/complaints/${c.id}/edit`}>Edit</Link>}
        {c.canWithdraw && <button type="button" className="btn-civic btn-ghost-civic" onClick={() => setDialog('withdraw')}>Withdraw</button>}
        {c.canDelete && <button type="button" className="btn-civic btn-danger-civic" onClick={() => setDialog('delete')}>Delete</button>}
      </div>}
    </section>
    {c.canResubmit && <section className="panel" aria-labelledby="resubmit-heading">
      <h2 id="resubmit-heading" className="panel-title">{c.status === 'clarification_requested' ? 'Answer the question' : 'Correct and resubmit'}</h2>
      <ResubmitForm complaint={c} onDone={updated => { setComplaint(updated); setNotice('Sent back for review with a new 72-hour deadline.'); }} />
    </section>}
    {isAdmin && c.status === 'pending_review' && <ReviewPanel complaint={c} onDecided={(updated, message) => { setComplaint(updated); setNotice(message); window.scrollTo({ top: 0 }); }} />}
    {c.canRoute && <RoutePanel complaint={c} onRouted={(updated, message) => { setComplaint(updated); setNotice(message); window.scrollTo({ top: 0 }); }} />}
    {c.resolution && <section className="panel" aria-labelledby="resolution-heading">
      <h2 id="resolution-heading" className="panel-title">How it was resolved</h2>
      <div className="version">
        <AuthImage fileId={c.resolution.image} alt="Photo of the completed work" className="version-img" />
        <div>
          <p className="muted small mb-1">{c.resolution.university} · verified {formatDate(c.resolution.verifiedAt, true)}</p>
          <p className="description mb-0">{c.resolution.note}</p>
        </div>
      </div>
    </section>}
    {(isAdmin || c.isOfficer) && ['approved', 'resolved'].includes(c.status) && <ChallengePanel complaint={c} isAdmin={isAdmin} />}
    {c.canReadNotes && <DepartmentNotes key={c.department?.id || 'none'} complaint={c} />}
    <section className="panel">
      <h2 className="panel-title">Photos</h2>
      <div className="photo-grid large">{c.images.map((fileId, i) => <AuthImage key={fileId} fileId={fileId} alt={`Photo ${i + 1} of ${c.title}`} className="photo-tile-img" />)}</div>
    </section>
    {c.location && <section className="panel">
      <h2 className="panel-title">Pinned location</h2>
      <LocationPicker value={c.location} readOnly />
    </section>}
    {insider && <section className="panel">
      <h2 className="panel-title">Review history</h2>
      <History history={c.history} />
    </section>}
    {backLink}
    <WithdrawDialog id={c.id} open={dialog === 'withdraw'} onClose={() => setDialog(null)} onDone={updated => { setComplaint(updated); setDialog(null); setNotice('The complaint was withdrawn.'); }} />
    <DeleteDialog id={c.id} open={dialog === 'delete'} onClose={() => setDialog(null)} onDone={() => navigate('/complaints', { replace: true, state: { notice: 'The complaint was deleted.' } })} />
  </div>;
}
