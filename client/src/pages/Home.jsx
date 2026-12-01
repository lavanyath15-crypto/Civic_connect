import React, { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { ThemeToggle } from '../context/ThemeContext';
import { Brand } from '../features/auth/AuthShell';
import { PUBLIC_ROLES, ROLES } from '../utils/roles';
import { api } from '../services/api';
import { capitalize, formatDate } from '../utils/complaints';

const stages = [
  ['Report', 'Spot a local problem', 'A citizen shares a description, location and photos so reviewers can see what needs attention.'],
  ['Review', 'Find the right people', 'Government reviews the report. A department adds observations and invited universities propose solutions.'],
  ['Collaborate', 'Build the solution', 'The selected university brings students and a faculty mentor together. An approved industry partner can contribute expertise or resources.'],
  ['Verify', 'Check the outcome', 'Faculty reviews the final evidence. Government verifies the solution before resolving the complaint and inviting citizen feedback.']
];

const principles = [
  ['People decide', 'CivicConnect can suggest a category, a priority or suitable universities. Every approval, selection and resolution is made by a person.'],
  ['Reporters stay protected', 'A citizen can report anonymously. Other users never see who filed it; only the Government Admin can.'],
  ['One accountable path', 'Each report moves through clear stages with a named owner, from submission to verified resolution.']
];

function Neighborhood() {
  return <svg className="neighborhood" viewBox="0 0 480 330" role="img" aria-label="Illustrated neighborhood with a civic hall, apartments, a park and a location pin">
    <defs>
      <pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#bcc6ad" strokeWidth="1"/></pattern>
      <pattern id="windows" width="25" height="24" patternUnits="userSpaceOnUse"><rect x="5" y="5" width="10" height="13" fill="#f9eac4" stroke="#203c35" strokeWidth="2"/></pattern>
    </defs>
    <rect width="480" height="330" fill="#e4ead6"/><rect width="480" height="330" fill="url(#grid)"/>
    <g stroke="#203c35" strokeWidth="3" strokeLinejoin="round">
      <circle cx="372" cy="69" r="34" fill="#efbd52"/>
      <path d="M0 254Q89 195 184 235T365 202Q423 171 480 184V330H0Z" fill="#93aa85"/>
      <path d="M0 273L480 250V330H0Z" fill="#507665"/>
      <path d="M200 253L234 251L364 330H248Z" fill="#f0dfb9"/>
      <path d="M39 243V136L98 122L115 134V243Z" fill="#bc9eb6"/>
      <path d="M47 144H98V232H47Z" fill="url(#windows)"/>
      <path d="M350 237V130L403 116L429 129V237Z" fill="#eb9b7d"/>
      <path d="M358 139H407V227H358Z" fill="url(#windows)"/>
      <path d="M133 172L227 116L321 172Z" fill="#e28d71"/>
      <path d="M143 178H311V246H143Z" fill="#cfb68a"/>
      {[153,191,229,267].map(x=><rect key={x} x={x} y="178" width="19" height="63" fill="#fff0ca"/>)}
      <path d="M133 241H322V249H133ZM125 249H330V256H125Z" fill="#f4dfa8"/>
      <circle cx="227" cy="150" r="8" fill="#f1c452"/>
      <path d="M227 107S200 78 200 61a27 27 0 0 1 54 0c0 17-27 46-27 46Z" fill="#f18e74"/><circle cx="227" cy="61" r="9" fill="#fff1cc"/>
      {[ [54,256],[105,264],[340,249],[443,247] ].map(([x,y])=><g key={x} transform={`translate(${x} ${y})`}><path d="M0 0v-41"/><path d="M-17-32Q-22-46-10-54Q-8-77 7-68Q16-65 15-55Q30-42 16-32Z" fill="#456f58"/></g>)}
    </g>
  </svg>;
}

// Visitors see only the Admin-written summary and general area of approved complaints.
function ApprovedReports({ signedIn }) {
  const [reports, setReports] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { api('/complaints/public').then(res => setReports(res.data)).catch(() => setFailed(true)); }, []);
  if (failed) return <p className="muted">Approved reports could not be loaded right now.</p>;
  if (!reports) return <p className="muted" role="status">Loading approved reports…</p>;
  if (!reports.length) return <div className="report-empty"><strong>No reports have been approved yet.</strong><p className="muted mb-0">Approved reports appear here after the Government Admin reviews them.</p></div>;
  return <div className="public-reports">
    {reports.map(r => {
      const body = <>
        <span className="badges badges-start"><span className="status-badge tone-plum">{capitalize(r.category)}</span>{r.status === 'resolved' && <span className="status-badge tone-forest">Resolved</span>}</span>
        <h3>{r.title}</h3>
        <p>{r.publicSummary}</p>
        <span className="muted small">{r.publicArea} · approved {formatDate(r.approvedAt)}</span>
      </>;
      return signedIn
        ? <Link key={r.id} to={'/complaints/' + r.id} className="public-report">{body}</Link>
        : <article key={r.id} className="public-report">{body}</article>;
    })}
  </div>;
}

export default function Home() {
  const { user } = useAuth();
  return <div className="home">
    <header className="site-header">
      <nav className="wrap navrow" aria-label="Main navigation">
        <Brand />
        <div className="navlinks"><a href="#how">How it works</a><a href="#reports">Reports</a><a href="#roles">Who takes part</a></div>
        <div className="navtools">
          <ThemeToggle />
          {user
            ? <Link className="btn-civic btn-primary-civic" to="/dashboard">Dashboard</Link>
            : <><Link className="btn-civic btn-ghost-civic hide-sm" to="/login">Log in</Link><Link className="btn-civic btn-primary-civic" to="/register">Join</Link></>}
        </div>
      </nav>
    </header>

    <main id="top">
      <section className="wrap hero">
        <div>
          <p className="eyebrow-pill"><i className="dot dot-forest" /> Citizens <i className="dot dot-plum" /> Government <i className="dot dot-gold" /> Universities <i className="dot dot-coral" /> Industry</p>
          <h1>Local issues.<br /><mark>Shared solutions.</mark></h1>
          <p className="lead-text">Bring a neighborhood problem to the people who can solve it. CivicConnect turns citizen reports into university-led projects, reviewed by government and backed by industry.</p>
          <div className="cta-row">
            {user
              ? <Link className="btn-civic btn-primary-civic btn-lg-civic" to="/dashboard">Go to your dashboard <span aria-hidden="true">→</span></Link>
              : <Link className="btn-civic btn-primary-civic btn-lg-civic" to="/register?role=citizen">Join as a citizen <span aria-hidden="true">→</span></Link>}
            <a className="btn-civic btn-ghost-civic btn-lg-civic" href="#how">See how it works</a>
          </div>
          {!user && <p className="muted small-print">Already have an account? <Link to="/login">Log in</Link></p>}
        </div>
        <figure className="hero-art">
          <Neighborhood />
          <figcaption><span>Community field guide</span><span aria-hidden="true">✳</span></figcaption>
          <span className="sticker" aria-hidden="true">Reviewed by people at every step</span>
        </figure>
      </section>

      <section id="how" className="wrap section">
        <p className="eyebrow">How it works</p>
        <h2 className="section-title">How a report becomes a solution</h2>
        <ol className="steps">
          {stages.map(([label, title, body], index) => <li key={label} className="step">
            <span className="step-num" aria-hidden="true">{index + 1}</span>
            <span className="step-label">{label}</span>
            <h3>{title}</h3>
            <p>{body}</p>
          </li>)}
        </ol>
      </section>

      <section id="reports" className="wrap section">
        <p className="eyebrow">Approved reports</p>
        <h2 className="section-title">Recently approved and resolved problems</h2>
        <ApprovedReports signedIn={Boolean(user)} />
        {!user && <p className="muted small-print">Log in to see photos and full details.</p>}
      </section>

      <section id="roles" className="wrap section">
        <p className="eyebrow">Who takes part</p>
        <h2 className="section-title">Everyone has a clear role</h2>
        <div className="roles">
          <article className="role-card feature">
            <h3>Government Admin</h3>
            <p>One accountable administrator reviews every report, selects university proposals and verifies each outcome before a complaint is resolved.</p>
          </article>
          {PUBLIC_ROLES.map(key => <article key={key} className="role-card">
            <h3>{ROLES[key].label}</h3>
            <p>{ROLES[key].blurb}</p>
            {!user && <Link to={'/register?role=' + key}>Join as {ROLES[key].label.toLowerCase()} <span aria-hidden="true">→</span></Link>}
          </article>)}
        </div>
      </section>

      <section className="band" aria-labelledby="principles-heading">
        <div className="wrap">
          <h2 id="principles-heading" className="section-title">Built for accountable decisions</h2>
          <div className="principles">
            {principles.map(([title, body]) => <div key={title} className="principle"><h3>{title}</h3><p>{body}</p></div>)}
          </div>
        </div>
      </section>

      <section className="wrap section">
        <div className="cta-panel">
          <div>
            <h2>Spotted a problem in your neighborhood?</h2>
            <p>Create a free account in under a minute. Citizens, universities, faculty, students, officers and companies all start here.</p>
          </div>
          <div className="cta-row">
            {user
              ? <Link className="btn-civic btn-primary-civic btn-lg-civic" to="/dashboard">Go to your dashboard</Link>
              : <><Link className="btn-civic btn-primary-civic btn-lg-civic" to="/register">Create an account</Link><Link className="btn-civic btn-ghost-civic btn-lg-civic" to="/login">Log in</Link></>}
          </div>
        </div>
      </section>
    </main>

    <footer className="wrap site-footer">
      <Brand />
      <span className="muted">Connecting citizens, government, universities and industry.</span>
      <a href="#top">Back to top <span aria-hidden="true">↑</span></a>
    </footer>
  </div>;
}
