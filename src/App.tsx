import { Link, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { Shell } from "./components/Shell";
import { useStore } from "./store";
import { ApplicationsPage } from "./pages/ApplicationsPage";
import { SignInPage, SignUpPage } from "./pages/AuthPages";
import { ComposerPage } from "./pages/ComposerPage";
import { FeedPage } from "./pages/FeedPage";
import { JobsPage } from "./pages/JobsPage";
import { MessagesPage } from "./pages/MessagesPage";
import { NetworkPage } from "./pages/NetworkPage";
import { NotificationsPage } from "./pages/NotificationsPage";
import { PostPage } from "./pages/PostPage";
import { EditProfilePage } from "./pages/EditProfilePage";
import { ProfilePage } from "./pages/ProfilePage";
import { SearchPage } from "./pages/SearchPage";

function Private() {
  const { me } = useStore();
  const location = useLocation();
  if (!me) {
    const next = `${location.pathname}${location.search}`;
    return <Navigate to={`/signin?next=${encodeURIComponent(next)}`} replace />;
  }
  return <Outlet />;
}

function Missing() {
  return (
    <div className="page">
      <section className="missing-card">
        <p className="eyebrow">Off the board</p>
        <h1>Not on the board</h1>
        <p className="lede">That page is not here. The feed only holds job openings and notes from people looking for work.</p>
        <div className="cluster">
          <Link className="button" to="/">Back to the feed</Link>
          <Link className="button secondary" to="/jobs">See jobs</Link>
        </div>
      </section>
    </div>
  );
}

export function App() {
  return (
    <Routes>
      <Route path="/signin" element={<SignInPage />} />
      <Route path="/signup" element={<SignUpPage />} />
      <Route element={<Shell />}>
        <Route path="/" element={<FeedPage />} />
        <Route path="/jobs" element={<JobsPage />} />
        <Route path="/p/:id" element={<PostPage />} />
        <Route path="/people/:id" element={<ProfilePage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route element={<Private />}>
          <Route path="/compose" element={<ComposerPage />} />
          <Route path="/compose/:postId" element={<ComposerPage />} />
          <Route path="/messages" element={<MessagesPage />} />
          <Route path="/messages/:threadId" element={<MessagesPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/network" element={<NetworkPage />} />
          <Route path="/applications" element={<ApplicationsPage />} />
          <Route path="/me" element={<ProfilePage />} />
          <Route path="/me/edit" element={<EditProfilePage />} />
        </Route>
        <Route path="*" element={<Missing />} />
      </Route>
    </Routes>
  );
}
