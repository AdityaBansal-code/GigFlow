import { Analytics } from '@vercel/analytics/react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import PublicRoute from './components/PublicRoute';
import AuthInitializer from './components/AuthInitializer';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Gigs from './pages/Gigs';
import CreateGig from './pages/CreateGig';
import GigDetails from './pages/GigDetails';
import ViewBids from './pages/ViewBids';
import Dashboard from './pages/Dashboard';
import UserProfile from './pages/UserProfile';
import EditProfile from './pages/EditProfile';
import NotFound from './pages/NotFound';
import { sanitizeAnalyticsEvent } from './utils/analytics.js';

function App() {
  return (
    <BrowserRouter>
      <AuthInitializer />
      {import.meta.env.PROD && (
        <Analytics beforeSend={event => sanitizeAnalyticsEvent(event, window.location.origin)} />
      )}
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route
            path="login"
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            }
          />
          <Route
            path="register"
            element={
              <PublicRoute>
                <Register />
              </PublicRoute>
            }
          />
          <Route path="gigs" element={<Gigs />} />
          <Route path="gigs/:id" element={<GigDetails />} />
          <Route
            path="gigs/new"
            element={
              <ProtectedRoute>
                <CreateGig />
              </ProtectedRoute>
            }
          />
          <Route
            path="gigs/:id/bids"
            element={
              <ProtectedRoute>
                <ViewBids />
              </ProtectedRoute>
            }
          />
          <Route
            path="dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="profile/edit"
            element={
              <ProtectedRoute>
                <EditProfile />
              </ProtectedRoute>
            }
          />
          <Route path="profile/:userId" element={<UserProfile />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
