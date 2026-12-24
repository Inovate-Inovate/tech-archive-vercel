import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import logo from "../../assets/logos/tech_archive_logo.svg";
import styles from "./AdminLayout.module.css";

export default function AdminLayout() {
  const navigate = useNavigate();

  function handleLogout() {
    localStorage.clear();
    sessionStorage.clear();
    navigate("/login");
  }

  const tabClass = ({ isActive }) => `${styles.tab} ${isActive ? styles.activeTab : ""}`;

  return (
    <div className={styles.page}>
      <header className={styles.topbar}>
        <Link to="/admin" className={styles.brand} aria-label="Tech Archive admin home">
          <img src={logo} alt="" className={styles.logo} />
          <span className={styles.brandName}>Tech Archive</span>
          <span className={styles.adminBadge}>Admin</span>
        </Link>

        <div className={styles.topbarActions}>
          <Link to="/feed" className={styles.backLink}>
            <span className="material-symbols-outlined">arrow_back</span>
            <span className={styles.backLabel}>Back to feed</span>
          </Link>
          <Link to="/profile/me" className={styles.iconButton} aria-label="Your profile" title="Your profile">
            <span className="material-symbols-outlined">account_circle</span>
          </Link>
          <button type="button" className={styles.logoutButton} onClick={handleLogout}>
            <span className="material-symbols-outlined">logout</span>
            <span className={styles.logoutLabel}>Logout</span>
          </button>
        </div>
      </header>

      <main className={styles.main}>
        <nav className={styles.tabs} aria-label="Admin sections">
          <NavLink to="/admin" end className={tabClass}>
            <span className="material-symbols-outlined">dashboard</span>
            Overview
          </NavLink>
          <NavLink to="/admin/posts" className={tabClass}>
            <span className="material-symbols-outlined">article</span>
            Posts
          </NavLink>
          <NavLink to="/admin/tags" className={tabClass}>
            <span className="material-symbols-outlined">label</span>
            Tags
          </NavLink>
        </nav>

        <Outlet />
      </main>
    </div>
  );
}
