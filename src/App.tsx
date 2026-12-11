import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/auth/AuthContext';
import { RouteGuard } from '@/auth/RouteGuard';
import { ToastProvider } from '@/components/ui';
import { ConsolePage } from '@/pages/console/ConsolePage';
import { DashboardPage } from '@/pages/DashboardPage';
import { JoinEventPage } from '@/pages/JoinEventPage';
import { LandingPage } from '@/pages/LandingPage';
import { LoginPage } from '@/pages/LoginPage';
import { MySchedulePage } from '@/pages/MySchedulePage';
import { PeoplePage } from '@/pages/PeoplePage';
import { PublicEventPage } from '@/pages/PublicEventPage';
import { QrSharePage } from '@/pages/QrSharePage';
import { SettingsPage } from '@/pages/SettingsPage';
import { EventBuilderPage } from '@/pages/builder/EventBuilderPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 4000,
      retry: 1,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <Routes>
              {/* Public routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/e/:eventId" element={<PublicEventPage />} />

              {/* Attendee routes */}
              <Route
                path="/e/:eventId/join"
                element={
                  <RouteGuard
                    allowedRoles={['AUDIENCE', 'PARTICIPANT', 'TEAM', 'MANAGER']}
                  >
                    <JoinEventPage />
                  </RouteGuard>
                }
              />
              <Route
                path="/e/:eventId/me"
                element={
                  <RouteGuard
                    allowedRoles={['AUDIENCE', 'PARTICIPANT', 'TEAM', 'MANAGER']}
                  >
                    <MySchedulePage />
                  </RouteGuard>
                }
              />

              {/* Organiser routes */}
              <Route
                path="/dashboard"
                element={
                  <RouteGuard allowedRoles={['MANAGER', 'TEAM']}>
                    <DashboardPage />
                  </RouteGuard>
                }
              />
              <Route
                path="/builder/new"
                element={
                  <RouteGuard allowedRoles={['MANAGER']}>
                    <EventBuilderPage />
                  </RouteGuard>
                }
              />
              <Route
                path="/builder/:eventId"
                element={
                  <RouteGuard allowedRoles={['MANAGER']}>
                    <EventBuilderPage />
                  </RouteGuard>
                }
              />
              <Route
                path="/e/:eventId/manage"
                element={
                  <RouteGuard allowedRoles={['MANAGER']}>
                    <ConsolePage mode="manage" />
                  </RouteGuard>
                }
              />
              <Route
                path="/e/:eventId/team"
                element={
                  <RouteGuard allowedRoles={['MANAGER', 'TEAM']}>
                    <ConsolePage mode="team" />
                  </RouteGuard>
                }
              />
              <Route
                path="/e/:eventId/qr"
                element={
                  <RouteGuard allowedRoles={['MANAGER', 'TEAM']}>
                    <QrSharePage />
                  </RouteGuard>
                }
              />
              <Route
                path="/e/:eventId/settings"
                element={
                  <RouteGuard allowedRoles={['MANAGER']}>
                    <SettingsPage />
                  </RouteGuard>
                }
              />
              <Route
                path="/e/:eventId/people"
                element={
                  <RouteGuard allowedRoles={['MANAGER', 'TEAM']}>
                    <PeoplePage />
                  </RouteGuard>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
