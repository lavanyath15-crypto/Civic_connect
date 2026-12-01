import React from 'react';
import { Link } from 'react-router';
import { ThemeToggle } from '../../context/ThemeContext';

export function Brand() {
  return <Link className="brand" to="/"><span className="brand-mark" aria-hidden="true">✳</span><span className="brand-text">CivicConnect</span></Link>;
}

export default function AuthShell({ title, intro, children, footer }) {
  return <div className="auth-page">
    <header className="wrap auth-top"><Brand /><ThemeToggle /></header>
    <main className="wrap auth-main">
      <section className="auth-card">
        <h1>{title}</h1>
        <p className="muted">{intro}</p>
        {children}
        <p className="auth-footer">{footer}</p>
      </section>
    </main>
  </div>;
}

export function FormError({ message }) {
  if (!message) return null;
  return <div className="alert alert-danger form-alert" role="alert">{message}</div>;
}

export function PasswordField({ id, label, value, onChange, autoComplete, hint }) {
  const [visible, setVisible] = React.useState(false);
  return <div className="field">
    <label className="form-label" htmlFor={id}>{label}</label>
    <div className="password-wrap">
      <input id={id} className="form-control" type={visible ? 'text' : 'password'} value={value} onChange={e => onChange(e.target.value)}
        autoComplete={autoComplete} required minLength={autoComplete === 'new-password' ? 8 : undefined} maxLength={72} aria-describedby={hint ? id + '-hint' : undefined} />
      <button type="button" className="reveal" onClick={() => setVisible(!visible)} aria-pressed={visible} aria-label={visible ? 'Hide password' : 'Show password'}>{visible ? 'Hide' : 'Show'}</button>
    </div>
    {hint && <small id={id + '-hint'} className="muted">{hint}</small>}
  </div>;
}
