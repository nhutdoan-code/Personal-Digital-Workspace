import { lazy, Suspense, type ReactNode } from "react";
import { createBrowserRouter } from "react-router-dom";
import { WorkspaceLayout } from "@/layouts/WorkspaceLayout/WorkspaceLayout";
import { navItems } from "@/components/navigation/nav";
import HomePage from "@/pages/Home/HomePage";

const ProjectsPage = lazy(() => import("@/pages/Projects/ProjectsPage"));
const GardenPage = lazy(() => import("@/pages/Garden/GardenPage"));
const JournalPage = lazy(() => import("@/pages/Journal/JournalPage"));
const ProfilePage = lazy(() => import("@/pages/Profile/ProfilePage"));
const SettingsPage = lazy(() => import("@/pages/Settings/SettingsPage"));
const NotImplementedPage = lazy(() => import("@/pages/NotImplemented/NotImplementedPage"));
const NotFoundPage = lazy(() => import("@/pages/NotFound/NotFoundPage"));

function PageLoading() {
  return (
    <div className="mx-auto w-full max-w-[var(--content-max)] px-[var(--content-px)] py-[var(--content-py)]" aria-busy="true" aria-label="Loading">
      <div className="skeleton mb-3 h-3 w-40" />
      <div className="skeleton mb-6 h-7 w-72" />
      <div className="skeleton mb-2 h-12 w-full" />
      <div className="skeleton mb-2 h-12 w-full" />
      <div className="skeleton h-12 w-2/3" />
    </div>
  );
}

const s = (node: ReactNode) => <Suspense fallback={<PageLoading />}>{node}</Suspense>;

const planned = navItems.filter((n) => n.status === "planned").map((n) => ({ path: n.path.slice(1), element: s(<NotImplementedPage />) }));

export const router = createBrowserRouter([
  {
    path: "/",
    element: <WorkspaceLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "projects", element: s(<ProjectsPage />) },
      { path: "projects/:id", element: s(<ProjectsPage />) },
      { path: "garden", element: s(<GardenPage />) },
      { path: "garden/:id", element: s(<GardenPage />) },
      { path: "journal", element: s(<JournalPage />) },
      { path: "journal/:id", element: s(<JournalPage />) },
      { path: "profile", element: s(<ProfilePage />) },
      { path: "settings", element: s(<SettingsPage />) },
      ...planned,
      { path: "*", element: s(<NotFoundPage />) },
    ],
  },
]);
