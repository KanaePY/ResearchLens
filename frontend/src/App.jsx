import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout.jsx";
import { ProtectedRoute } from "./components/ProtectedRoute.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import { AdminPage } from "./pages/AdminPage.jsx";
import { AuthPage } from "./pages/AuthPage.jsx";
import { CollectionsPage } from "./pages/CollectionsPage.jsx";
import { ComparisonsPage } from "./pages/ComparisonsPage.jsx";
import { DashboardPage } from "./pages/DashboardPage.jsx";
import { PapersPage } from "./pages/PapersPage.jsx";
import { ProfilePage } from "./pages/ProfilePage.jsx";
import { SearchPage } from "./pages/SearchPage.jsx";

function PrivateShell({ children, adminOnly = false }) {
  return (
    <ProtectedRoute adminOnly={adminOnly}>
      <Layout>{children}</Layout>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<AuthPage />} />
          <Route
            path="/"
            element={
              <PrivateShell>
                <DashboardPage />
              </PrivateShell>
            }
          />
          <Route
            path="/collections"
            element={
              <PrivateShell>
                <CollectionsPage />
              </PrivateShell>
            }
          />
          <Route
            path="/search"
            element={
              <PrivateShell>
                <SearchPage />
              </PrivateShell>
            }
          />
          <Route
            path="/papers"
            element={
              <PrivateShell>
                <PapersPage />
              </PrivateShell>
            }
          />
          <Route
            path="/comparisons"
            element={
              <PrivateShell>
                <ComparisonsPage />
              </PrivateShell>
            }
          />
          <Route
            path="/profile"
            element={
              <PrivateShell>
                <ProfilePage />
              </PrivateShell>
            }
          />
          <Route
            path="/admin"
            element={
              <PrivateShell adminOnly>
                <AdminPage />
              </PrivateShell>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
