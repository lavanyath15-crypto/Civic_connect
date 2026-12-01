import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { FormError, PasswordField } from '../auth/AuthShell';
import { memberSince, ROLES } from '../../utils/roles';

function ChangePassword() {
  const { changePassword } = useAuth();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = field => value => setForm(current => ({ ...current, [field]: value }));

  async function submit(event) {
    event.preventDefault();
    setError('');
    setDone(false);
    if (form.newPassword !== form.confirm) return setError('The new passwords do not match');
    setBusy(true);
    try {
      await changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword });
      setForm({ currentPassword: '', newPassword: '', confirm: '' });
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return <form className="panel" onSubmit={submit} aria-labelledby="password-heading">
    <h2 id="password-heading" className="panel-title">Change password</h2>
    <p className="muted">Changing your password signs you out on every other device.</p>
    <FormError message={error} />
    {done && <div className="alert alert-success form-alert" role="status">Your password was changed.</div>}
    <PasswordField id="currentPassword" label="Current password" value={form.currentPassword} onChange={set('currentPassword')} autoComplete="current-password" />
    <PasswordField id="newPassword" label="New password" value={form.newPassword} onChange={set('newPassword')} autoComplete="new-password" hint="At least 8 characters." />
    <PasswordField id="confirmPassword" label="Confirm new password" value={form.confirm} onChange={set('confirm')} autoComplete="new-password" />
    <button className="btn-civic btn-primary-civic" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</button>
  </form>;
}

export default function Profile() {
  const { user } = useAuth();
  return <div className="dash-grid">
    <section className="panel" aria-labelledby="details-heading">
      <h2 id="details-heading" className="panel-title">Account details</h2>
      <dl className="facts">
        <dt>Name</dt><dd>{user.name}</dd>
        <dt>Email</dt><dd>{user.email}</dd>
        <dt>Role</dt><dd>{ROLES[user.role]?.label}</dd>
        {user.organization && <><dt>Organization</dt><dd>{user.organization.name}</dd></>}
        <dt>Member since</dt><dd>{memberSince(user.createdAt)}</dd>
      </dl>
    </section>
    <ChangePassword />
  </div>;
}
