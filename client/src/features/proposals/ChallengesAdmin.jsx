import React, { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../../services/api';
import { FormError } from '../auth/AuthShell';
import { challengeState } from './proposalParts';
import { formatDate } from '../../utils/complaints';

export default function ChallengesAdmin() {
  const [list, setList] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api('/admin/challenges').then(res => setList(res.data)).catch(err => setError(err.message)); }, []);
  return <div className="stack">
    <FormError message={error} />
    {!list && !error && <p className="muted" role="status">Loading challenges…</p>}
    {list?.length === 0 && <section className="panel empty-state">
      <h2 className="panel-title">No challenges yet</h2>
      <p className="muted mb-0">Open an approved complaint and use “Open to universities” to invite proposals.</p>
    </section>}
    {list?.length > 0 && <section className="panel">
      <ul className="complaint-list">
        {list.map(c => {
          const state = challengeState(c);
          return <li key={c.id}>
            <Link to={'/admin/challenges/' + c.id} className="complaint-row">
              <span className="complaint-main">
                <strong>{c.complaint.title}</strong>
                <span className="muted">{c.invited.length} invited · {c.proposalCount} proposal{c.proposalCount === 1 ? '' : 's'} · deadline {formatDate(c.deadline, true)}</span>
              </span>
              <span className={'status-badge tone-' + state.tone}>{state.label}</span>
            </Link>
          </li>;
        })}
      </ul>
    </section>}
  </div>;
}
