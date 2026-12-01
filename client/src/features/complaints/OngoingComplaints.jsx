import React from 'react';
import { Link } from 'react-router';
import { api } from '../../services/api';
import { usePolling } from '../../hooks/usePolling';
import StageTracker from '../../components/StageTracker';
import { FormError } from '../auth/AuthShell';
import { capitalize, formatDate } from '../../utils/complaints';

const loadOngoing = () => api('/complaints/ongoing').then(res => res.data);

// Shared by the Government Admin, citizen and department officer dashboards; the server decides which complaints each sees.
export default function OngoingComplaints({ title = 'Ongoing complaints', empty = 'No complaints are in progress right now.', action = null }) {
  const { data, error } = usePolling(loadOngoing);
  return <section className="panel" aria-labelledby="ongoing-heading">
    <div className="panel-head">
      <h2 id="ongoing-heading" className="panel-title">{title}</h2>
      <span className="muted small">{data ? `${data.complaints.length} in progress` : 'Loading…'}{action && <> · {action}</>}</span>
    </div>
    <FormError message={error} />
    {data?.complaints.length === 0 && <p className="muted mb-0">{empty}</p>}
    {data?.complaints.length > 0 && <ul className="ongoing-list">
      {data.complaints.map(c => <li key={c.id}>
        <Link to={'/complaints/' + c.id} className="ongoing-item">
          <span className="ongoing-head">
            <strong>{c.title}</strong>
            <span className={'status-badge tone-' + (c.priority === 'critical' ? 'coral' : c.priority === 'high' ? 'gold' : 'grey')}>{capitalize(c.priority)}</span>
          </span>
          <StageTracker stages={data.stages} step={c.step} />
          <span className="ongoing-now"><span className="muted">Step {c.step} of {data.stages.length} · {c.stage}:</span> {c.detail}</span>
          <span className="muted small">{capitalize(c.category)} · updated {formatDate(c.updatedAt, true)}</span>
        </Link>
      </li>)}
    </ul>}
  </section>;
}
