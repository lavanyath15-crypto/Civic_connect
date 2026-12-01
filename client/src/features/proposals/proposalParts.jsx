import React, { useEffect, useMemo, useState } from 'react';
import AuthImage from '../../components/AuthImage';
import { formatDate } from '../../utils/complaints';
import { preparePhotos } from '../../utils/photos';

export const PROPOSAL_STATUS = {
  submitted: { label: 'Submitted', tone: 'gold' },
  changes_requested: { label: 'Changes requested', tone: 'plum' },
  selected: { label: 'Selected · awaiting acceptance', tone: 'forest' },
  accepted: { label: 'Accepted', tone: 'forest' },
  declined: { label: 'Declined', tone: 'coral' },
  expired: { label: 'Acceptance time expired', tone: 'grey' }
};

export function ProposalBadge({ status }) {
  const info = PROPOSAL_STATUS[status] || { label: 'No proposal yet', tone: 'grey' };
  return <span className={'status-badge tone-' + info.tone}>{info.label}</span>;
}

// Describes where a challenge stands, for both the Admin and universities.
export function challengeState(challenge) {
  if (challenge.status === 'verified') return { label: 'Verified · complaint resolved', tone: 'forest' };
  if (challenge.status === 'completed') return { label: 'Completed · awaiting verification', tone: 'gold' };
  if (challenge.status === 'accepted') return { label: 'Accepted · work in progress', tone: 'forest' };
  if (challenge.selection && !challenge.selection.expired) return { label: 'Waiting for acceptance', tone: 'gold' };
  if (challenge.deadlinePassed) return { label: 'Deadline passed', tone: 'grey' };
  return { label: 'Open for proposals', tone: 'plum' };
}

export function hoursLeft(date) {
  const ms = new Date(date) - Date.now();
  if (ms <= 0) return 'time is up';
  const hours = Math.floor(ms / 3600000);
  const minutes = Math.floor((ms % 3600000) / 60000);
  return `${hours} h ${minutes} min left`;
}

export function Version({ version, label }) {
  return <article className="version">
    <AuthImage fileId={version.image} alt={'Proposal photo, version ' + version.number} className="version-img" />
    <div>
      <p className="muted small mb-1">{label || 'Version ' + version.number} · {formatDate(version.submittedAt, true)}</p>
      <h3 className="version-title">{version.title}</h3>
      <p className="description mb-0">{version.summary}</p>
    </div>
  </article>;
}

export function VersionHistory({ versions }) {
  if (versions.length < 2) return null;
  return <details className="versions">
    <summary>Earlier versions ({versions.length - 1})</summary>
    {versions.slice(0, -1).reverse().map(v => <Version key={v.number} version={v} />)}
  </details>;
}

// Exactly one photo per version; JPG, PNG or WebP up to 2 MB.
export function SinglePhoto({ file, setFile, setError, required }) {
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);
  async function choose(event) {
    const chosen = event.target.files[0];
    event.target.value = '';
    if (!chosen) return;
    try {
      const [ready] = await preparePhotos([chosen]);
      setError('');
      setFile(ready);
    } catch (err) {
      setError(err.message);
    }
  }
  return <div className="field">
    <span className="form-label" id="photo-label">Photo {required ? '' : '(optional — keeps the current photo if empty)'}</span>
    <div className="photo-grid">
      {file && <div className="photo-tile">
        <img src={preview} alt="Selected proposal photo" />
        <button type="button" className="photo-remove" onClick={() => setFile(null)} aria-label="Remove photo">×</button>
      </div>}
      {!file && <label className="photo-add">
        <input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={choose} aria-labelledby="photo-label" />
        <span aria-hidden="true">＋</span> Add photo
      </label>}
    </div>
    <small className="muted">One JPG, PNG or WebP image. Large photos are resized automatically.</small>
  </div>;
}

export const toIso = local => (local ? new Date(local).toISOString() : '');
export function localInput(date) {
  const d = new Date(date);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}
