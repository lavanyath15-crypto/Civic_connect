import React, { useState } from 'react';
import { api } from '../../services/api';
import { FormError } from '../auth/AuthShell';
import AuthImage from '../../components/AuthImage';
import { SinglePhoto } from './proposalParts';
import { formatDate } from '../../utils/complaints';

// Every "mark as complete" attempt with the Government Admin's decision, newest first.
export function CompletionHistory({ completions }) {
  if (!completions?.length) return null;
  return <ol className="notes">
    {[...completions].reverse().map((c, i) => <li key={i} className="note">
      <div className="version">
        <AuthImage fileId={c.image} alt="Photo of the completed work" className="version-img" />
        <div>
          <p className="muted small mb-1">Marked complete {formatDate(c.submittedAt, true)}</p>
          <p className="description">{c.note}</p>
          {c.decision === 'verified' && <span className="status-badge tone-forest">Verified {formatDate(c.decidedAt, true)}</span>}
          {c.decision === 'rejected' && <p className="notice notice-warn mb-0"><strong>Not accepted:</strong> {c.decisionNote}</p>}
          {!c.decision && <span className="status-badge tone-gold">Waiting for Government verification</span>}
        </div>
      </div>
    </li>)}
  </ol>;
}

// University Admin: one photo of the finished work and a short note.
export function MarkCompleteForm({ challengeId, onDone }) {
  const [note, setNote] = useState('');
  const [photo, setPhoto] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    if (!photo) return setError('Add one photo of the finished work');
    const body = new FormData();
    body.append('note', note);
    body.append('image', photo);
    setBusy(true);
    setError('');
    try {
      await api(`/universities/mine/challenges/${challengeId}/complete`, { method: 'POST', body });
      onDone('Marked as complete. The Government Admin will now verify the work.');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  return <form onSubmit={submit}>
    <FormError message={error} />
    <div className="field">
      <label className="form-label" htmlFor="done-note">What was done?</label>
      <textarea id="done-note" className="form-control" rows={4} value={note} onChange={e => setNote(e.target.value)} required minLength={10} maxLength={2000} placeholder="Describe the finished work so the Government Admin can verify it." />
    </div>
    <SinglePhoto file={photo} setFile={setPhoto} setError={setError} required />
    <button className="btn-civic btn-primary-civic" disabled={busy}>{busy ? 'Sending…' : 'Mark as complete'}</button>
  </form>;
}

// Government Admin: verify (resolves the complaint) or send it back with a reason.
export function VerifyPanel({ challengeId, onDone }) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function act(path, body, message) {
    setBusy(true);
    setError('');
    try {
      const res = await api(`/admin/challenges/${challengeId}/${path}`, { method: 'POST', body });
      onDone(res.data, message);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  return <div className="review-actions">
    <FormError message={error} />
    {!rejecting && <div className="form-actions">
      <button type="button" className="btn-civic btn-primary-civic" disabled={busy} onClick={() => act('verify', {}, 'Verified. The complaint is now resolved.')}>Verify and resolve complaint</button>
      <button type="button" className="btn-civic btn-danger-civic" disabled={busy} onClick={() => setRejecting(true)}>Not done yet</button>
    </div>}
    {rejecting && <form onSubmit={e => { e.preventDefault(); act('reject-completion', { reason }, 'Sent back to the university with your reason.'); }} className="resubmit-form">
      <div className="field">
        <label className="form-label" htmlFor="reject-reason">Why is it not complete?</label>
        <textarea id="reject-reason" className="form-control" rows={3} value={reason} onChange={e => setReason(e.target.value)} required minLength={3} maxLength={1000} />
      </div>
      <div className="form-actions">
        <button className="btn-civic btn-danger-civic" disabled={busy}>{busy ? 'Sending…' : 'Send back to university'}</button>
        <button type="button" className="btn-civic btn-ghost-civic" onClick={() => setRejecting(false)}>Cancel</button>
      </div>
    </form>}
  </div>;
}
