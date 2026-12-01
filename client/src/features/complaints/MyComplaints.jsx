import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { api } from '../../services/api';
import { FormError } from '../auth/AuthShell';
import StatusBadge from './StatusBadge';
import { capitalize, formatDate } from '../../utils/complaints';

export function ComplaintList({ complaints }) {
  return <ul className="complaint-list">
    {complaints.map(c => <li key={c.id}>
      <Link to={'/complaints/' + c.id} className="complaint-row">
        <span className="complaint-main">
          <strong>{c.title}</strong>
          <span className="muted">{capitalize(c.category)} · {capitalize(c.severity)} severity · {formatDate(c.createdAt)}</span>
        </span>
        <span className="badges">{c.overdue && <span className="status-badge tone-coral">Overdue</span>}<StatusBadge status={c.status} /></span>
      </Link>
    </li>)}
  </ul>;
}

export default function MyComplaints() {
  const { state } = useLocation();
  const [complaints, setComplaints] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api('/complaints/mine').then(res => setComplaints(res.data)).catch(err => setError(err.message)); }, []);

  return <div className="stack">
    {state?.notice && <div className="alert alert-success form-alert" role="status">{state.notice}</div>}
    <div className="page-actions"><Link className="btn-civic btn-primary-civic" to="/complaints/new">Report a problem</Link></div>
    <FormError message={error} />
    {!complaints && !error && <p className="muted" role="status">Loading your complaints…</p>}
    {complaints?.length === 0 && <section className="panel empty-state">
      <h2 className="panel-title">No complaints yet</h2>
      <p className="muted">When you report a problem it will appear here with its review status.</p>
      <Link className="btn-civic btn-primary-civic" to="/complaints/new">Report your first problem</Link>
    </section>}
    {complaints?.length > 0 && <section className="panel"><ComplaintList complaints={complaints} /></section>}
  </div>;
}
