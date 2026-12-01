import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { api } from '../../services/api';
import { FormError } from '../auth/AuthShell';
import StatusBadge from '../complaints/StatusBadge';
import { capitalize, formatDate } from '../../utils/complaints';

const TABS = [
  { key: 'pending_review', label: 'Waiting for review' },
  { key: 'clarification_requested', label: 'Awaiting citizen' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'approved', label: 'Approved' },
  { key: 'unrouted', label: 'Needs routing' },
  { key: 'resolved', label: 'Resolved' },
  { key: 'withdrawn', label: 'Withdrawn' }
];

export default function ReviewQueue() {
  const [params, setParams] = useSearchParams();
  const status = TABS.some(t => t.key === params.get('status')) ? params.get('status') : 'pending_review';
  const [list, setList] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setList(null);
    setError('');
    api('/admin/complaints?status=' + status).then(res => setList(res.data)).catch(err => setError(err.message));
  }, [status]);

  return <div className="stack">
    <div className="segmented wrap-tabs" role="group" aria-label="Complaint status">
      {TABS.map(t => <button key={t.key} type="button" aria-pressed={status === t.key} className={status === t.key ? 'active' : ''} onClick={() => setParams({ status: t.key })}>{t.label}</button>)}
    </div>
    <FormError message={error} />
    {!list && !error && <p className="muted" role="status">Loading complaints…</p>}
    {list?.length === 0 && <section className="panel empty-state"><h2 className="panel-title">Nothing here</h2><p className="muted mb-0">No complaints have this status right now.</p></section>}
    {list?.length > 0 && <section className="panel">
      <ul className="complaint-list">
        {list.map(c => <li key={c.id}>
          <Link to={'/complaints/' + c.id} className="complaint-row">
            <span className="complaint-main">
              <strong>{c.title}</strong>
              <span className="muted">
                {capitalize(c.category)} · {capitalize(c.severity)} severity{c.status === 'pending_review' ? ` · suggested ${c.suggestedPriority} priority` : ''}{c.priority ? ` · ${c.priority} priority` : ''}{c.status === 'approved' ? ` · ${c.department ? c.department.name : 'not routed'}` : ''}
              </span>
              <span className="muted">
                {c.reporter?.name}{c.anonymous ? ' (anonymous)' : ''} · submitted {formatDate(c.createdAt)}{c.status === 'pending_review' ? ` · due ${formatDate(c.reviewDueAt, true)}` : ''}
              </span>
            </span>
            <span className="badges">{c.overdue && <span className="status-badge tone-coral">Overdue</span>}<StatusBadge status={c.status} /></span>
          </Link>
        </li>)}
      </ul>
    </section>}
  </div>;
}
