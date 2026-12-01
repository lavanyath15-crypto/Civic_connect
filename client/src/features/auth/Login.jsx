import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../../context/AuthContext';
import AuthShell, { FormError, PasswordField } from './AuthShell';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login({ email, password });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return <AuthShell title="Welcome back" intro="Log in to follow reports and continue your work."
    footer={<>New to CivicConnect? <Link to="/register">Create an account</Link></>}>
    <form onSubmit={submit}>
      <FormError message={error} />
      <div className="field">
        <label className="form-label" htmlFor="email">Email</label>
        <input id="email" className="form-control" type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" required />
      </div>
      <PasswordField id="password" label="Password" value={password} onChange={setPassword} autoComplete="current-password" />
      <button className="btn-civic btn-primary-civic w-full" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
    </form>
  </AuthShell>;
}
