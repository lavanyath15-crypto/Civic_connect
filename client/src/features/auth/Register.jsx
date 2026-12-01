import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { PUBLIC_ROLES, ROLES } from '../../utils/roles';
import AuthShell, { FormError, PasswordField } from './AuthShell';

function OrganizationPicker({ kind, value, onChange }) {
  const [options, setOptions] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    setOptions(null);
    setError('');
    api(kind === 'department' ? '/departments' : '/universities').then(res => setOptions(res.data)).catch(err => setError(err.message));
  }, [kind]);

  const label = kind === 'department' ? 'Department' : 'University';
  if (error) return <FormError message={error} />;
  if (!options) return <p className="muted" role="status">Loading {label.toLowerCase()} list…</p>;
  if (!options.length) return <p className="notice">{kind === 'department' ? 'No departments are available yet.' : 'No universities have registered yet. A University Admin needs to create an account for the university first.'}</p>;
  return <div className="field">
    <label className="form-label" htmlFor="organization">{label}</label>
    <select id="organization" className="form-select" value={value} onChange={e => onChange(e.target.value)} required>
      <option value="">Choose your {label.toLowerCase()}</option>
      {options.map(o => <option key={o.id} value={o.id} disabled={o.hasOfficer}>{o.name}{o.hasOfficer ? ' (officer already assigned)' : ''}</option>)}
    </select>
  </div>;
}

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [role, setRole] = useState(PUBLIC_ROLES.includes(params.get('role')) ? params.get('role') : 'citizen');
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', organizationName: '', organizationId: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const info = ROLES[role];
  const set = field => value => setForm(current => ({ ...current, [field]: value }));

  function chooseRole(next) {
    setRole(next);
    setForm(current => ({ ...current, organizationName: '', organizationId: '' }));
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (form.password !== form.confirm) return setError('The two passwords do not match');
    setBusy(true);
    const details = { name: form.name, email: form.email, password: form.password, role };
    if (info.creates) details.organizationName = form.organizationName;
    if (info.joins) details.organizationId = form.organizationId;
    try {
      await register(details);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return <AuthShell title="Create your account" intro="Choose how you will take part. Your account is ready as soon as you register."
    footer={<>Already registered? <Link to="/login">Log in</Link></>}>
    <form onSubmit={submit}>
      <fieldset className="role-grid">
        <legend className="form-label">I am joining as</legend>
        {PUBLIC_ROLES.map(key => <label key={key} className={'role-option' + (role === key ? ' selected' : '')}>
          <input type="radio" name="role" value={key} checked={role === key} onChange={() => chooseRole(key)} />
          <strong>{ROLES[key].label}</strong>
          <span>{ROLES[key].blurb}</span>
        </label>)}
      </fieldset>
      <FormError message={error} />
      <div className="field">
        <label className="form-label" htmlFor="name">Full name</label>
        <input id="name" className="form-control" value={form.name} onChange={e => set('name')(e.target.value)} autoComplete="name" required minLength={2} maxLength={80} />
      </div>
      <div className="field">
        <label className="form-label" htmlFor="email">Email</label>
        <input id="email" className="form-control" type="email" value={form.email} onChange={e => set('email')(e.target.value)} autoComplete="email" required />
      </div>
      {info.creates && <div className="field">
        <label className="form-label" htmlFor="organizationName">{info.creates}</label>
        <input id="organizationName" className="form-control" value={form.organizationName} onChange={e => set('organizationName')(e.target.value)} required minLength={2} maxLength={120} />
      </div>}
      {info.joins && <OrganizationPicker kind={info.joins} value={form.organizationId} onChange={set('organizationId')} />}
      <PasswordField id="password" label="Password" value={form.password} onChange={set('password')} autoComplete="new-password" hint="At least 8 characters." />
      <PasswordField id="confirm" label="Confirm password" value={form.confirm} onChange={set('confirm')} autoComplete="new-password" />
      <button className="btn-civic btn-primary-civic w-full" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
    </form>
  </AuthShell>;
}
