import React from 'react';
import { Link } from 'react-router';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { usePolling } from '../../hooks/usePolling';
import ProgressRing from '../../components/ProgressRing';
import { FormError } from '../auth/AuthShell';
import OngoingComplaints from '../complaints/OngoingComplaints';

const loadSummary = () => api('/analytics/admin').then(res => res.data);

export default function GovernmentDashboard() {
  const { user } = useAuth();
  const { data: s, error } = usePolling(loadSummary);
  return <div className="stack">
    <section className="panel welcome-panel welcome-row">
      <div>
        <p className="eyebrow">Government Admin</p>
        <h2>Welcome, {user.name.split(' ')[0]}.</h2>
        <p className="mb-0">{s ? (s.pending ? `${s.pending} complaint${s.pending === 1 ? '' : 's'} waiting for your review.` : 'No complaints are waiting for review.') : 'Loading…'}</p>
      </div>
      <Link className="btn-civic btn-primary-civic btn-lg-civic" to="/admin/complaints">Open review queue</Link>
    </section>
    <FormError message={error} />
    {s?.overdue > 0 && <Link to="/admin/complaints" className="alert alert-danger form-alert overdue-alert">
      {s.overdue === 1 ? '1 complaint has waited more than 72 hours. It stays pending until you decide.' : `${s.overdue} complaints have waited more than 72 hours. They stay pending until you decide.`}
    </Link>}
    {s?.unrouted > 0 && <Link to="/admin/complaints?status=unrouted" className="alert alert-warning form-alert overdue-alert">
      {s.unrouted === 1 ? '1 approved complaint needs' : `${s.unrouted} approved complaints need`} a department. Open the Needs routing list.
    </Link>}
    <section className="panel" aria-labelledby="admin-stats">
      <div className="panel-head">
        <h2 id="admin-stats" className="panel-title">All complaints</h2>
        <span className="muted small">{s ? `${s.total} in total · updates every 30 seconds` : 'Loading…'}</span>
      </div>
      {s && <div className="progress-rings">
        <ProgressRing label="Waiting for review" value={s.pending} total={s.total} />
        <ProgressRing label="Awaiting citizen" value={s.clarification} total={s.total} />
        <ProgressRing label="Approved" value={s.approved} total={s.total} />
        <ProgressRing label="Rejected" value={s.rejected} total={s.total} />
        <ProgressRing label="Resolved" value={s.resolved} total={s.total} />
      </div>}
    </section>
    <OngoingComplaints />
  </div>;
}
