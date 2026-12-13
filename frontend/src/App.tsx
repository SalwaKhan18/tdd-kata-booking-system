import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth/AuthContext";
import { Navigation } from "./components/Navigation";
import { AdminPage } from "./pages/AdminPage";
import { AuthPage } from "./pages/AuthPage";
import { EventsPage } from "./pages/EventsPage";
import { MyBookingsPage } from "./pages/MyBookingsPage";

function ProtectedLayout() {
  const { session } = useAuth();
  if (!session) return <Navigate to="/login" replace />;
  return (
    <>
      <Navigation />
      <Outlet />
    </>
  );
}

function AdminRoute() {
  const { session } = useAuth();
  return session?.user.role === "ADMIN" ? <AdminPage /> : <Navigate to="/events" replace />;
}

function AppRoutes() {
  const { session } = useAuth();
  return (
    <Routes>
      <Route
        path="/login"
        element={session ? <Navigate to="/events" replace /> : <AuthPage />}
      />
      <Route
        path="/register"
        element={session ? <Navigate to="/events" replace /> : <AuthPage mode="register" />}
      />
      <Route element={<ProtectedLayout />}>
        <Route index element={<Navigate to="/events" replace />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/bookings" element={<MyBookingsPage />} />
        <Route path="/admin" element={<AdminRoute />} />
      </Route>
      <Route path="*" element={<Navigate to={session ? "/events" : "/login"} replace />} />
    </Routes>
  );
}

export function App() {
  return <AppRoutes />;
}
