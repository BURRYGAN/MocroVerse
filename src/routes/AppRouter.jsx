import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import MainLayout from "../layouts/MainLayout";
import Auth from "../pages/Auth";
import AuthCallback from "../pages/AuthCallback";
import ProtectedRoute from "./ProtectedRoute";
import GuestRoute from "./GuestRoute";
import RoleRoute from "./RoleRoute";

const Home = lazy(() => import("../pages/Home"));
const Discover = lazy(() => import("../pages/Discover"));
const Profile = lazy(() => import("../pages/Profile"));
const Friends = lazy(() => import("../pages/Friends"));
const Chat = lazy(() => import("../pages/Chat"));
const Notifications = lazy(() => import("../pages/Notifications"));
const Reels = lazy(() => import("../pages/Reels"));
const Tournaments = lazy(() => import("../pages/Tournaments"));
const LFG = lazy(() => import("../pages/LFG"));
const Streamer = lazy(() => import("../pages/Streamer"));
const MapPage = lazy(() => import("../pages/MapPage"));
const Stats = lazy(() => import("../pages/Stats"));
const Admin = lazy(() => import("../pages/Admin"));
const UserProfile = lazy(() => import("../pages/UserProfile"));

function RouteFallback() {
  return (
    <div className="mx-auto max-w-4xl space-y-5 p-4 md:p-6">
      <div className="panel-strong relative overflow-hidden p-6 md:p-8">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.4]" />
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-violet-600/30 blur-3xl" />
        <div className="relative flex items-center gap-4">
          <div className="h-12 w-12 animate-pulse rounded-2xl bg-white/[0.06]" />
          <div className="flex-1 space-y-3">
            <div className="h-4 w-1/3 animate-pulse rounded bg-white/[0.06]" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-white/[0.04]" />
          </div>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {[0, 1].map((i) => (
          <div key={i} className="panel p-5">
            <div className="space-y-3">
              <div className="h-3 w-1/3 animate-pulse rounded bg-white/[0.06]" />
              <div className="h-3 w-2/3 animate-pulse rounded bg-white/[0.04]" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-white/[0.04]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AppRouter() {
  return (
    <Routes>
      <Route
        path="/auth"
        element={
          <GuestRoute>
            <Auth />
          </GuestRoute>
        }
      />

      <Route path="/auth/callback" element={<AuthCallback />} />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route
          index
          element={
            <Suspense fallback={<RouteFallback />}>
              <Home />
            </Suspense>
          }
        />
        <Route
          path="discover"
          element={
            <Suspense fallback={<RouteFallback />}>
              <Discover />
            </Suspense>
          }
        />
        <Route
          path="profile"
          element={
            <Suspense fallback={<RouteFallback />}>
              <Profile />
            </Suspense>
          }
        />
        <Route
          path="users/:id"
          element={
            <Suspense fallback={<RouteFallback />}>
              <UserProfile />
            </Suspense>
          }
        />
        <Route
          path="friends"
          element={
            <Suspense fallback={<RouteFallback />}>
              <Friends />
            </Suspense>
          }
        />
        <Route
          path="chat"
          element={
            <Suspense fallback={<RouteFallback />}>
              <Chat />
            </Suspense>
          }
        />
        <Route
          path="notifications"
          element={
            <Suspense fallback={<RouteFallback />}>
              <Notifications />
            </Suspense>
          }
        />
        <Route
          path="reels"
          element={
            <Suspense fallback={<RouteFallback />}>
              <Reels />
            </Suspense>
          }
        />
        <Route
          path="tournaments"
          element={
            <Suspense fallback={<RouteFallback />}>
              <Tournaments />
            </Suspense>
          }
        />
        <Route
          path="lfg"
          element={
            <Suspense fallback={<RouteFallback />}>
              <LFG />
            </Suspense>
          }
        />
        <Route
          path="streamer"
          element={
            <Suspense fallback={<RouteFallback />}>
              <Streamer />
            </Suspense>
          }
        />
        <Route
          path="map"
          element={
            <Suspense fallback={<RouteFallback />}>
              <MapPage />
            </Suspense>
          }
        />
        <Route
          path="stats"
          element={
            <Suspense fallback={<RouteFallback />}>
              <Stats />
            </Suspense>
          }
        />
        <Route
          path="admin"
          element={
            <RoleRoute roles={["admin", "moderator"]}>
              <Suspense fallback={<RouteFallback />}>
                <Admin />
              </Suspense>
            </RoleRoute>
          }
        />
      </Route>
    </Routes>
  );
}
