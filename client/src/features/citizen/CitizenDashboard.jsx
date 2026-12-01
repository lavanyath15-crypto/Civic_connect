import React from 'react';
import { Link } from 'react-router';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { usePolling } from '../../hooks/usePolling';
import ProgressRing from '../../components/ProgressRing';
import { FormError } from '../auth/AuthShell';
import { ComplaintList } from '../complaints/MyComplaints';

const loadDashboard = () => Promise.all([api('/analytics/citizen'), api('/complaints/mine')])
  .then(([summary, mine]) => ({ summary: summary.data, recent: mine.data.slice(0, 4) }));

export default function CitizenDashboard() {
  const { user } = useAuth();
  const { data, error } = usePolling(loadDashboard);
  const s = data?.summary;
  return <div className="stack">
    <section className="panel welcome-panel welcome-row">
      <div>
        <p className="eyebrow">Dashboard</p>
        <h2>Welcome, {user.name.split(' ')[0]}.</h2>
        <p className="mb-0">Report a local problem and follow it through review.</p>
      </div>
      <Link className="btn-civic btn-primary-civic btn-lg-civic" to="/complaints/new">Report a problem</Link>
    </section>
    <FormError message={error} />
    <section className="panel" aria-labelledby="stats-heading">
      <div className="panel-head">
        <h2 id="stats-heading" className="panel-title">Your complaints</h2>
        <span className="muted small">{s ? `${s.total} submitted · updates every 30 seconds` : 'Loading…'}</span>
      </div>
      {s && <div className="progress-rings">
        <ProgressRing label="Pending review" value={s.pending} total={s.total} />
        <ProgressRing label="Approved" value={s.approved} total={s.total} />
        <ProgressRing label="Resolved" value={s.resolved} total={s.total} />
      </div>}
    </section>
    <section className="panel" aria-labelledby="recent-heading">
      <div className="panel-head">
        <h2 id="recent-heading" className="panel-title">Recent activity</h2>
        {data?.recent.length > 0 && <Link to="/complaints">See all</Link>}
      </div>
      {data && (data.recent.length ? <ComplaintList complaints={data.recent} /> : <p className="muted mb-0">You have not reported any problems yet.</p>)}
    </section>
  </div>;
}
