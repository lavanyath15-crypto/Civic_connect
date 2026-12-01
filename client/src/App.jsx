import React from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { useAuth } from './context/AuthContext';
import Home from './pages/Home';
import Login from './features/auth/Login';
import Register from './features/auth/Register';
import DashboardLayout from './layouts/DashboardLayout';
import DashboardHome from './pages/DashboardHome';
import Profile from './features/profile/Profile';
import MyComplaints from './features/complaints/MyComplaints';
import ReportComplaint from './features/complaints/ReportComplaint';
import ComplaintDetails from './features/complaints/ComplaintDetails';
import ReviewQueue from './features/admin/ReviewQueue';
import DepartmentsAdmin from './features/admin/DepartmentsAdmin';
import ChallengesAdmin from './features/proposals/ChallengesAdmin';
import ChallengeAdmin from './features/proposals/ChallengeAdmin';
import UniversityChallenge from './features/proposals/UniversityChallenge';

function Loading() {
  return <div className="page-loading" role="status">Loading CivicConnect…</div>;
}

function SignedIn({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  return user ? children : <Navigate to="/login" replace />;
}

function CitizenOnly({ children }) {
  const { user } = useAuth();
  return user.role === 'citizen' ? children : <Navigate to="/dashboard" replace />;
}

function AdminOnly({ children }) {
  const { user } = useAuth();
  return user.role === 'government_admin' ? children : <Navigate to="/dashboard" replace />;
}

function UniversityOnly({ children }) {
  const { user } = useAuth();
  return user.role === 'university_admin' ? children : <Navigate to="/dashboard" replace />;
}

function SignedOut({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  return user ? <Navigate to="/dashboard" replace /> : children;
}

export default function App() {
  return <Routes>
    <Route path="/" element={<Home />} />
    <Route path="/login" element={<SignedOut><Login /></SignedOut>} />
    <Route path="/register" element={<SignedOut><Register /></SignedOut>} />
    <Route element={<SignedIn><DashboardLayout /></SignedIn>}>
      <Route path="/dashboard" element={<DashboardHome />} />
      <Route path="/account" element={<Profile />} />
      <Route path="/complaints" element={<CitizenOnly><MyComplaints /></CitizenOnly>} />
      <Route path="/complaints/new" element={<CitizenOnly><ReportComplaint key="new" /></CitizenOnly>} />
      <Route path="/complaints/:id" element={<ComplaintDetails />} />
      <Route path="/admin/complaints" element={<AdminOnly><ReviewQueue /></AdminOnly>} />
      <Route path="/admin/departments" element={<AdminOnly><DepartmentsAdmin /></AdminOnly>} />
      <Route path="/admin/challenges" element={<AdminOnly><ChallengesAdmin /></AdminOnly>} />
      <Route path="/admin/challenges/:id" element={<AdminOnly><ChallengeAdmin /></AdminOnly>} />
      <Route path="/university/challenges/:id" element={<UniversityOnly><UniversityChallenge /></UniversityOnly>} />
      <Route path="/complaints/:id/edit" element={<CitizenOnly><ReportComplaint key="edit" /></CitizenOnly>} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>;
}
