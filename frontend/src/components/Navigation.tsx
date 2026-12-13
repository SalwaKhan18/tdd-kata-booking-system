import { CalendarDays, LogOut, Ticket, UserRound } from "lucide-react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export function Navigation() {
  const { session, signOut } = useAuth();
  if (!session) return null;

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <NavLink className="brand" to="/events" aria-label="Gather home">Gather<span>.</span></NavLink>
        <nav className="nav-links" aria-label="Main navigation">
          <NavLink to="/events"><CalendarDays size={17} aria-hidden="true" />Events</NavLink>
          <NavLink to="/bookings"><Ticket size={17} aria-hidden="true" />My bookings</NavLink>
          {session.user.role === "ADMIN" && (
            <NavLink to="/admin">Admin dashboard</NavLink>
          )}
        </nav>
        <div className="account-menu">
          <span className="account-menu__user">
            <UserRound size={16} aria-hidden="true" />
            <span className="account-menu__identity">
              <strong>{session.user.name}</strong>
              <small>{session.user.email}</small>
            </span>
          </span>
          <button className="logout-button" onClick={signOut} type="button">
            <LogOut size={16} aria-hidden="true" />
            <span>Log out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
