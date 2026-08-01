import { NavLink, Outlet } from "react-router-dom";

export default function Layout() {
  return (
    <div className="app-shell">
      <header className="site-header">
        <NavLink className="brand" to="/" aria-label="Koho home">
          <span className="brand-mark">K</span>
          <span>Koho</span>
        </NavLink>
        <nav className="main-nav" aria-label="Main navigation">
          <NavLink to="/quizzes">Quizzes</NavLink>
          <NavLink to="/join">Join</NavLink>
          <NavLink to="/history">History</NavLink>
        </nav>
        <NavLink className="button small" to="/quizzes/new">Create quiz</NavLink>
      </header>
      <Outlet />
      <footer className="site-footer">Koho · React, Express, Socket.IO and MongoDB</footer>
    </div>
  );
}
