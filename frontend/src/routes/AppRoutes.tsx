import { lazy, Suspense } from 'react';
import { Route, Routes, Navigate } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { Loader } from '../components/common/States';
import { AdminRoute, ProtectedRoute } from './guards';

// Route-level code splitting
const LoginPage = lazy(() => import('../pages/auth/LoginPage'));
const LegalPage = lazy(() => import('../pages/auth/LegalPage'));
const HomePage = lazy(() => import('../pages/home/HomePage'));
const PostPage = lazy(() => import('../pages/home/PostPage'));
const PostBoardPage = lazy(() => import('../pages/home/PostBoardPage'));
const PostTopicPage = lazy(() => import('../pages/home/PostTopicPage'));
const NotificationsPage = lazy(() => import('../pages/home/NotificationsPage'));
const SavedPage = lazy(() => import('../pages/home/SavedPage'));
const DiscussionPage = lazy(() => import('../pages/communities/DiscussionPage'));
const BoardPage = lazy(() => import('../pages/communities/BoardPage'));
const SearchPage = lazy(() => import('../pages/search/SearchPage'));
const RankingPage = lazy(() => import('../pages/search/RankingPage'));
const CompetitionsPage = lazy(() => import('../pages/competitions/CompetitionsPage'));
const CompetitionDetailPage = lazy(() => import('../pages/competitions/CompetitionDetailPage'));
const BookTicketPage = lazy(() => import('../pages/competitions/BookTicketPage'));
const ParticipatePage = lazy(() => import('../pages/competitions/ParticipatePage'));
const BookingPreviewPage = lazy(() => import('../pages/competitions/BookingPreviewPage'));
const ParticipationPassPage = lazy(() => import('../pages/competitions/ParticipationPassPage'));
const TicketsPage = lazy(() => import('../pages/competitions/TicketsPage'));
const TicketVerifyPage = lazy(() => import('../pages/competitions/TicketVerifyPage'));
const PredictPage = lazy(() => import('../pages/competitions/PredictPage'));
const MailboxPage = lazy(() => import('../pages/mailbox/MailboxPage'));
const MailPage = lazy(() => import('../pages/mailbox/MailPage'));
const ProfilePage = lazy(() => import('../pages/profile/ProfilePage'));
const AdminPage = lazy(() => import('../pages/admin/AdminPage'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'));

/**
 * Screen map (36 reference screens → routes) is documented in docs/screen-documentation.md.
 * Public: login, legal, feed, posts, boards, search, ranking, competitions, profiles.
 * Signed-in: create/interact, booking, participation, predictions, mailbox, notifications.
 */
/**
 * Every page's code is fetched quietly once the app is idle, so moving between pages never waits on
 * a download (no spinner flash between tabs).
 */
function prefetchPages() {
  const all = [import('../pages/auth/LoginPage'), import('../pages/auth/LegalPage'), import('../pages/home/HomePage'), import('../pages/home/PostPage'), import('../pages/home/PostBoardPage'), import('../pages/home/PostTopicPage'), import('../pages/home/NotificationsPage'), import('../pages/home/SavedPage'), import('../pages/communities/DiscussionPage'), import('../pages/communities/BoardPage'), import('../pages/search/SearchPage'), import('../pages/search/RankingPage'), import('../pages/competitions/CompetitionsPage'), import('../pages/competitions/CompetitionDetailPage'), import('../pages/competitions/BookTicketPage'), import('../pages/competitions/ParticipatePage'), import('../pages/competitions/BookingPreviewPage'), import('../pages/competitions/ParticipationPassPage'), import('../pages/competitions/TicketsPage'), import('../pages/competitions/TicketVerifyPage'), import('../pages/competitions/PredictPage'), import('../pages/mailbox/MailboxPage'), import('../pages/mailbox/MailPage'), import('../pages/profile/ProfilePage'), import('../pages/admin/AdminPage'), import('../pages/NotFoundPage')];
  void Promise.allSettled(all);
}
if (typeof window !== 'undefined') {
  const idle = (cb: () => void) => (typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback(cb, { timeout: 4000 }) : setTimeout(cb, 2500));
  window.addEventListener('load', () => idle(prefetchPages), { once: true });
}

export function AppRoutes() {
  return (
    <Suspense fallback={<Loader />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/terms" element={<LegalPage kind="terms" />} />
        <Route path="/privacy" element={<LegalPage kind="privacy" />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<AppShell />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/post/:id" element={<PostPage />} />
            <Route path="/post/:id/discussion" element={<PostBoardPage />} />
            <Route path="/post/:id/discussion/:topicId" element={<PostTopicPage />} />
            <Route path="/discussion" element={<DiscussionPage />} />
            <Route path="/discussion/:slug" element={<BoardPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/explore" element={<Navigate to="/search" replace />} />
            <Route path="/ranking" element={<RankingPage />} />
            <Route path="/competitions" element={<CompetitionsPage />} />
            <Route path="/competitions/:slug" element={<CompetitionDetailPage />} />
            <Route path="/competitions/:slug/book" element={<BookTicketPage />} />
            <Route path="/competitions/:slug/participate" element={<ParticipatePage />} />
            <Route path="/bookings/:id" element={<BookingPreviewPage />} />
            <Route path="/participations/:id" element={<ParticipationPassPage />} />
            <Route path="/tickets" element={<TicketsPage />} />
            <Route path="/tickets/:code" element={<TicketVerifyPage />} />
            <Route path="/predict" element={<PredictPage />} />
            <Route path="/mailbox" element={<MailboxPage />} />
            <Route path="/mailbox/:id" element={<MailPage />} />
            <Route path="/u/:username" element={<ProfilePage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/saved" element={<SavedPage />} />
            <Route element={<AdminRoute />}>
              <Route path="/admin" element={<AdminPage />} />
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}
