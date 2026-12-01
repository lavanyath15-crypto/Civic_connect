import React from 'react';
import { Link } from 'react-router';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { usePolling } from '../../hooks/usePolling';
import ProgressRing from '../../components/ProgressRing';
import { FormError } from '../auth/AuthShell';
import { ProposalBadge, challengeState } from '../proposals/proposalParts';
import { formatDate } from '../../utils/complaints';

const loadInvitations = () => api('/universities/mine/challenges').then(res => res.data);

export default function UniversityDashboard() {
  const { user } = useAuth();
  const { data: invitations, error } = usePolling(loadInvitations);
  const submitted = invitations?.filter(i => i.proposalStatus).length || 0;
  const won = invitations?.filter(i => ['selected', 'accepted'].includes(i.proposalStatus)).length || 0;
  return <div className="stack">
    <section className="panel welcome-panel">
      <p className="eyebrow">{user.organization?.name || 'University Admin'}</p>
      <h2>Welcome, {user.name.split(' ')[0]}.</h2>
      <p className="mb-0">The Government Admin invites your university to propose solutions for approved civic problems. You can submit one proposal per invitation.</p>
    </section>
    <FormError message={error} />
    <section className="panel" aria-labelledby="uni-stats">
      <div className="panel-head">
        <h2 id="uni-stats" className="panel-title">Your invitations</h2>
        <span className="muted small">{invitations ? `${invitations.length} invitation${invitations.length === 1 ? '' : 's'} · updates every 30 seconds` : 'Loading…'}</span>
      </div>
      {invitations && <div className="progress-rings">
        <ProgressRing label="Proposals submitted" value={submitted} total={invitations.length} />
        <ProgressRing label="Selected or accepted" value={won} total={invitations.length} />
      </div>}
    </section>
    <section className="panel" aria-labelledby="uni-list">
      <h2 id="uni-list" className="panel-title">Invitations</h2>
      {invitations?.length === 0 && <p className="muted mb-0">No invitations yet. They appear here when the Government Admin invites your university.</p>}
      {invitations?.length > 0 && <ul className="complaint-list">
        {invitations.map(i => {
          const state = challengeState(i);
          return <li key={i.id}>
            <Link to={'/university/challenges/' + i.id} className="complaint-row">
              <span className="complaint-main">
                <strong>{i.complaint.title}</strong>
                <span className="muted">{i.complaint.publicArea} · deadline {formatDate(i.deadline, true)} · {state.label}</span>
              </span>
              <ProposalBadge status={i.proposalStatus} />
            </Link>
          </li>;
        })}
      </ul>}
    </section>
  </div>;
}
