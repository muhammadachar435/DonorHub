import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { LocaleProvider } from './context/LocaleContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { Layout } from './layouts/Layout.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import Home from './pages/Home.jsx';

// Route-level code splitting for secondary and role-protected portals (< 2s on 3G)
const Emergency = lazy(() => import('./pages/Emergency.jsx'));
const RegisterDonor = lazy(() => import('./pages/RegisterDonor.jsx'));
const RegisterHospital = lazy(() => import('./pages/RegisterHospital.jsx'));
const Login = lazy(() => import('./pages/Login.jsx'));

const DonorDashboard = lazy(() => import('./pages/donor/DonorDashboard.jsx'));
const DonorProfile = lazy(() => import('./pages/donor/DonorProfile.jsx'));
const DonorMatches = lazy(() => import('./pages/donor/DonorMatches.jsx'));
const DonorHistory = lazy(() => import('./pages/donor/DonorHistory.jsx'));
const NotificationsPage = lazy(() => import('./pages/donor/NotificationsPage.jsx'));

const HospitalDashboard = lazy(() => import('./pages/hospital/HospitalDashboard.jsx'));
const CreateBloodRequest = lazy(() => import('./pages/hospital/CreateBloodRequest.jsx'));
const RequestDetail = lazy(() => import('./pages/hospital/RequestDetail.jsx'));
const HospitalInventory = lazy(() => import('./pages/hospital/HospitalInventory.jsx'));

const AdminLayout = lazy(() => import('./layouts/AdminLayout.jsx'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard.jsx'));
const AdminHospitals = lazy(() => import('./pages/admin/AdminHospitals.jsx'));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers.jsx'));
const AdminCities = lazy(() => import('./pages/admin/AdminCities.jsx'));
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings.jsx'));
const AdminAuditLogs = lazy(() => import('./pages/admin/AdminAuditLogs.jsx'));

const Unauthorized401 = lazy(() => import('./pages/errors/Unauthorized401.jsx'));
const Forbidden403 = lazy(() => import('./pages/errors/Forbidden403.jsx'));
const NotFound404 = lazy(() => import('./pages/errors/NotFound404.jsx'));
const InternalError500 = lazy(() => import('./pages/errors/InternalError500.jsx'));

function RouteLoader() {
  return (
    <div
      className="container"
      role="status"
      aria-live="polite"
      style={{ padding: '4rem 1rem', textAlign: 'center', color: 'var(--color-text-muted)' }}
    >
      Loading view...
    </div>
  );
}

export function App() {
  return (
    <LocaleProvider>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<RouteLoader />}>
            <Routes>
              <Route path="/" element={<Layout />}>
                {/* Public Routes */}
                <Route index element={<Home />} />
                <Route path="emergency" element={<Emergency />} />
                <Route path="register-donor" element={<RegisterDonor />} />
                <Route path="register-hospital" element={<RegisterHospital />} />
                <Route path="login" element={<Login />} />

                {/* Hospital Role Protected Routes */}
                <Route element={<ProtectedRoute roles={['hospital']} />}>
                  <Route path="hospital" element={<HospitalDashboard />} />
                  <Route path="hospital/requests/new" element={<CreateBloodRequest />} />
                  <Route path="hospital/requests/:id" element={<RequestDetail />} />
                  <Route path="hospital/inventory" element={<HospitalInventory />} />
                </Route>

                {/* Donor Role Protected Routes */}
                <Route element={<ProtectedRoute roles={['donor']} />}>
                  <Route path="donor/dashboard" element={<DonorDashboard />} />
                  <Route path="donor/profile" element={<DonorProfile />} />
                  <Route path="donor/matches" element={<DonorMatches />} />
                  <Route path="donor/history" element={<DonorHistory />} />
                </Route>

                {/* Authenticated User Notifications */}
                <Route element={<ProtectedRoute />}>
                  <Route path="notifications" element={<NotificationsPage />} />
                </Route>

                {/* Admin Role Protected Routes with Sidebar Layout */}
                <Route element={<ProtectedRoute roles={['admin']} />}>
                  <Route path="admin" element={<AdminLayout />}>
                    <Route index element={<AdminDashboard />} />
                    <Route path="hospitals" element={<AdminHospitals />} />
                    <Route path="users" element={<AdminUsers />} />
                    <Route path="cities" element={<AdminCities />} />
                    <Route path="settings" element={<AdminSettings />} />
                    <Route path="audit-logs" element={<AdminAuditLogs />} />
                  </Route>
                </Route>

                {/* Error Showcase Routes */}
                <Route path="401" element={<Unauthorized401 />} />
                <Route path="403" element={<Forbidden403 />} />
                <Route path="404" element={<NotFound404 />} />
                <Route path="500" element={<InternalError500 />} />

                {/* Catch-all 404 Route */}
                <Route path="*" element={<NotFound404 />} />
              </Route>
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </LocaleProvider>
  );
}

export default App;
