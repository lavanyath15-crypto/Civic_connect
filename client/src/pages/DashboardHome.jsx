import React from 'react';
import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { initials, memberSince, ROLES } from '../utils/roles';
import CitizenDashboard from '../features/citizen/CitizenDashboard';
import GovernmentDashboard from '../features/admin/GovernmentDashboard';
import OfficerDashboard from '../features/departments/OfficerDashboard';
import UniversityDashboard from '../features/university/UniversityDashboard';

export default function DashboardHome() {
  const { user } = useAuth();
  if (user.role === 'citizen') return <CitizenDashboard />;
  if (user.role === 'government_admin') return <GovernmentDashboard />;
  if (user.role === 'department_officer') return <OfficerDashboard />;
  if (user.role === 'university_admin') return <UniversityDashboard />;
  const role = ROLES[user.role];
  return <div className="dash-grid">
    <section className="panel welcome-panel">
      <p className="eyebrow">Dashboard</p>
      <h2>Welcome, {user.name.split(' ')[0]}.</h2>
      <p>{role.blurb || 'Review complaints, choose proposals and verify outcomes across CivicConnect.'}</p>
      <p className="muted">The tools for your role will appear here as each part of CivicConnect is released.</p>
    </section>
    <section className="panel account-panel" aria-labelledby="account-heading">
      <h2 id="account-heading" className="panel-title">Your account</h2>
      <div className="identity">
        <span className="avatar avatar-lg" aria-hidden="true">{initials(user.name)}</span>
        <div>
          <strong>{user.name}</strong>
          <span className="role-badge">{role.label}</span>
        </div>
      </div>
      <dl className="facts">
        {user.organization && <><dt>{user.organization.type === 'department' ? 'Department' : user.organization.type === 'university' ? 'University' : 'Company'}</dt><dd>{user.organization.name}</dd></>}
        <dt>Member since</dt><dd>{memberSince(user.createdAt)}</dd>
      </dl>
      <Link className="btn-civic btn-ghost-civic" to="/account">Manage account</Link>
    </section>
  </div>;
}
