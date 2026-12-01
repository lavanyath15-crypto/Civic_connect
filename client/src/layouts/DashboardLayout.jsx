import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { ThemeToggle } from '../context/ThemeContext';
import { Brand } from '../features/auth/AuthShell';
import { initials, ROLES } from '../utils/roles';

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: '▦' },
  { to: '/complaints/new', label: 'Report a problem', icon: '＋', roles: ['citizen'] },
  { to: '/complaints', label: 'My complaints', icon: '☰', roles: ['citizen'], end: true },
  { to: '/admin/complaints', label: 'Review queue', icon: '✓', roles: ['government_admin'] },
  { to: '/admin/departments', label: 'Departments', icon: '⌂', roles: ['government_admin'] },
  { to: '/admin/challenges', label: 'University proposals', icon: '✎', roles: ['government_admin'] },
  { to: '/account', label: 'Account', icon: '◉' }
];

function pageTitle(path) {
  if (path === '/complaints/new') return 'Report a problem';
  if (path.endsWith('/edit')) return 'Edit complaint';
  if (path === '/admin/complaints') return 'Review queue';
  if (path === '/admin/departments') return 'Departments';
  if (path === '/admin/challenges') return 'University proposals';
  if (path.startsWith('/admin/challenges/')) return 'Proposals';
  if (path.startsWith('/university/challenges/')) return 'Invitation';
  if (path === '/complaints') return 'My complaints';
  if (path.startsWith('/complaints/')) return 'Complaint';
  return path === '/account' ? 'Account' : 'Dashboard';
}

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('civic-sidebar') === 'collapsed');
  const [menuOpen, setMenuOpen] = useState(false);
  const title = pageTitle(location.pathname);
  const links = NAV.filter(item => !item.roles || item.roles.includes(user.role));

  useEffect(() => setMenuOpen(false), [location.pathname]);
  useEffect(() => {
    if (!menuOpen) return;
    const close = event => event.key === 'Escape' && setMenuOpen(false);
    addEventListener('keydown', close);
    return () => removeEventListener('keydown', close);
  }, [menuOpen]);

  function toggleCollapsed() {
    localStorage.setItem('civic-sidebar', collapsed ? 'open' : 'collapsed');
    setCollapsed(!collapsed);
  }

  async function signOut() {
    navigate('/', { replace: true });
    await logout();
  }

  return <div className={'app-shell' + (collapsed ? ' collapsed' : '') + (menuOpen ? ' menu-open' : '')}>
    <aside className="sidebar" id="sidebar" aria-label="Main navigation">
      <div className="sidebar-head">
        <Brand />
        <button type="button" className="icon-btn collapse-btn" onClick={toggleCollapsed} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!collapsed}>
          <span aria-hidden="true">{collapsed ? '»' : '«'}</span>
        </button>
      </div>
      <nav className="side-nav">
        {links.map(item => <NavLink key={item.to} to={item.to} end={item.end} className="side-link" title={collapsed ? item.label : undefined}>
          <span className="side-icon" aria-hidden="true">{item.icon}</span><span className="side-label">{item.label}</span>
        </NavLink>)}
      </nav>
      <button type="button" className="side-link logout" onClick={signOut} title={collapsed ? 'Log out' : undefined}>
        <span className="side-icon" aria-hidden="true">⏻</span><span className="side-label">Log out</span>
      </button>
    </aside>
    {menuOpen && <div className="scrim" onClick={() => setMenuOpen(false)} aria-hidden="true" />}
    <div className="app-main">
      <header className="topbar">
        <button type="button" className="icon-btn menu-btn" onClick={() => setMenuOpen(true)} aria-label="Open menu" aria-controls="sidebar" aria-expanded={menuOpen}>
          <span aria-hidden="true">☰</span>
        </button>
        <h1 className="topbar-title">{title}</h1>
        <div className="topbar-tools">
          <ThemeToggle />
          <span className="avatar" title={user.name} aria-hidden="true">{initials(user.name)}</span>
          <span className="topbar-user"><strong>{user.name}</strong><small>{ROLES[user.role]?.label}</small></span>
        </div>
      </header>
      <main className="app-content"><Outlet /></main>
    </div>
  </div>;
}
