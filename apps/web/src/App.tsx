import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppProvider } from './lib/context';
import { AppShell } from './components/AppShell';
import { DashboardShell } from './components/DashboardShell';
import { HomePage } from './pages/HomePage';
import { DiscoverPage } from './pages/DiscoverPage';
import { VenueDetailPage } from './pages/VenueDetailPage';
import { EventDetailPage } from './pages/EventDetailPage';
import { AlliancePage } from './pages/AlliancePage';
import { ApplyPage } from './pages/ApplyPage';
import { ReservePage } from './pages/ReservePage';
import { SplitTablePage } from './pages/SplitTablePage';
import { ProfilePage } from './pages/ProfilePage';
import { TicketsPage } from './pages/TicketsPage';
import { TicketDetailPage } from './pages/TicketDetailPage';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import { SettingsPage } from './pages/SettingsPage';
import { PromoterPage } from './pages/PromoterPage';
import { VenueFormPage } from './pages/VenueFormPage';
import { EventFormPage } from './pages/EventFormPage';
import { SubscriptionsPage } from './pages/SubscriptionsPage';
import { AdminSuitePage } from './pages/dashboard/AdminSuitePage';
import { VenueOwnerSuitePage } from './pages/dashboard/VenueOwnerSuitePage';
import { BouncerSuitePage } from './pages/dashboard/BouncerSuitePage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppProvider>
        <BrowserRouter>
          <AppShell>
            <Routes>
              {/* Unified Discovery Hub (Clubs, Bars & Events seamlessly merged!) */}
              <Route path="/" element={<HomePage />} />
              <Route path="/clubs" element={<DiscoverPage initialTab="club" />} />
              <Route path="/clubs/:slug" element={<VenueDetailPage />} />
              <Route path="/bars" element={<DiscoverPage initialTab="bar" />} />
              <Route path="/bars/:slug" element={<VenueDetailPage />} />
              <Route path="/discover" element={<DiscoverPage initialTab="all" />} />
              <Route path="/venues" element={<DiscoverPage initialTab="all" />} />
              <Route path="/venues/:slug" element={<VenueDetailPage />} />
              <Route path="/reserve/:slug" element={<ReservePage />} />
              <Route path="/split/:token" element={<SplitTablePage />} />

              <Route path="/events" element={<DiscoverPage initialTab="events" />} />
              <Route path="/venues/:venueSlug/events/:eventSlug" element={<EventDetailPage />} />
              <Route path="/map" element={<DiscoverPage initialTab="all" initialMapMode="map" />} />
              <Route path="/alliance" element={<AlliancePage />} />
              <Route path="/apply" element={<ApplyPage />} />

              {/* Guest Profile & Settings Menu (NO Sidebar Dashboard for Guests!) */}
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/tickets" element={<TicketsPage />} />
              <Route path="/tickets/:id" element={<TicketDetailPage />} />
              <Route path="/checkout/success/:id" element={<TicketDetailPage isSuccessBanner />} />

              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/settings" element={<SettingsPage />} />

              {/* Creation / Editing Forms */}
              <Route path="/organizer/venues/new" element={<VenueFormPage />} />
              <Route path="/organizer/venues/:slug/edit" element={<VenueFormPage />} />
              <Route path="/organizer/venues/:venueId/events/new" element={<EventFormPage />} />
              <Route path="/organizer/subscriptions" element={<SubscriptionsPage />} />

              {/* Business & Operations Dashboards (Admin can preview ALL without switching accounts!) */}
              <Route path="/dashboard/admin" element={<AdminSuitePage mode="admin" />} />
              <Route path="/dashboard/admin/:section" element={<AdminSuitePage mode="admin" />} />

              <Route path="/dashboard/moderator" element={<AdminSuitePage mode="moderator" />} />
              <Route path="/dashboard/moderator/:section" element={<AdminSuitePage mode="moderator" />} />

              <Route path="/dashboard/club-owner" element={<VenueOwnerSuitePage roleMode="club_owner" />} />
              <Route path="/dashboard/club-owner/:section" element={<VenueOwnerSuitePage roleMode="club_owner" />} />

              <Route path="/dashboard/bar-owner" element={<VenueOwnerSuitePage roleMode="bar_owner" />} />
              <Route path="/dashboard/bar-owner/:section" element={<VenueOwnerSuitePage roleMode="bar_owner" />} />

              <Route path="/dashboard/event-manager" element={<VenueOwnerSuitePage roleMode="event_manager" />} />
              <Route path="/dashboard/event-manager/:section" element={<VenueOwnerSuitePage roleMode="event_manager" />} />

              <Route path="/dashboard/bouncer" element={<BouncerSuitePage />} />
              <Route path="/dashboard/bouncer/:section" element={<BouncerSuitePage />} />

              <Route
                path="/dashboard/promoter"
                element={
                  <DashboardShell roleOverride="promoter">
                    <PromoterPage />
                  </DashboardShell>
                }
              />

              {/* Guests go to clean /profile Settings Hub */}
              <Route path="/dashboard/user" element={<Navigate to="/profile" replace />} />
              <Route path="/dashboard/user/:section" element={<Navigate to="/profile" replace />} />

              {/* Legacy shortcuts */}
              <Route path="/admin" element={<Navigate to="/dashboard/admin" replace />} />
              <Route path="/organizer" element={<Navigate to="/dashboard/club-owner" replace />} />
              <Route path="/staff/scanner" element={<Navigate to="/dashboard/bouncer" replace />} />
              <Route path="/promoter" element={<Navigate to="/dashboard/promoter" replace />} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppShell>
        </BrowserRouter>
      </AppProvider>
    </QueryClientProvider>
  );
}

export default App;
