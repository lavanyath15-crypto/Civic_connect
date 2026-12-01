import React from 'react';
import { Link } from 'react-router';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { usePolling } from '../../hooks/usePolling';
import ProgressRing from '../../components/ProgressRing';
import { FormError } from '../auth/AuthShell';
import { capitalize, formatDate } from '../../utils/complaints';
import OngoingComplaints from '../complaints/OngoingComplaints';

const loadDepartment = () => api('/departments/mine/complaints').then(res => res.data);

export default function OfficerDashboard() {
  const { user } = useAuth();
  const { data: complaints, error } = usePolling(loadDepartment);
  const withNotes = complaints?.filter(c => c.noteCount > 0).length || 0;
  return <div className="stack">
    <section className="panel welcome-panel">
      <p className="eyebrow">{user.organization?.name || 'Department Officer'}</p>
      <h2>Welcome, {user.name.split(' ')[0]}.</h2>
      <p className="mb-0">Review complaints routed to your department and record your observations. Decisions stay with the Government Admin.</p>
    </section>
    <FormError message={error} />
    <section className="panel" aria-labelledby="dept-stats">
      <div className="panel-head">
        <h2 id="dept-stats" className="panel-title">Routed to your department</h2>
        <span className="muted small">{complaints ? `${complaints.length} complaint${complaints.length === 1 ? '' : 's'} · updates every 30 seconds` : 'Loading…'}</span>
      </div>
      {complaints && <div className="progress-rings">
        <ProgressRing label="With your notes" value={withNotes} total={complaints.length} />
        <ProgressRing label="Waiting for notes" value={complaints.length - withNotes} total={complaints.length} />
      </div>}
    </section>
    <OngoingComplaints title="In progress in your department" empty="No complaints routed to your department are in progress." />
    <section className="panel" aria-labelledby="dept-list">
      <h2 id="dept-list" className="panel-title">All complaints in your department</h2>
      {complaints?.length === 0 && <p className="muted mb-0">No approved complaints have been routed to your department yet.</p>}
      {complaints?.length > 0 && <ul className="complaint-list">
        {complaints.map(c => <li key={c.id}>
          <Link to={'/complaints/' + c.id} className="complaint-row">
            <span className="complaint-main">
              <strong>{c.title}</strong>
              <span className="muted">{capitalize(c.priority)} priority · {c.address} · approved {formatDate(c.approvedAt)}</span>
            </span>
            <span className="badges">{c.status === 'resolved' && <span className="status-badge tone-forest">Resolved</span>}{c.noteCount ? <span className="status-badge tone-forest">{c.noteCount} note{c.noteCount === 1 ? '' : 's'}</span> : <span className="status-badge tone-gold">No notes yet</span>}</span>
          </Link>
        </li>)}
      </ul>}
    </section>
  </div>;
}
