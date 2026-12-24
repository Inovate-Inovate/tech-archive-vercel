import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import BtnLoader from "../../components/loaders/btnLoader";
import avatarPlaceholder from "../../assets/avatars/avatar_placeholder.svg";
import { getAdminStats } from "../../utils/api";
import { formatDate } from "../../utils/date";
import styles from "./AdminOverview.module.css";

function handleAvatarError(event) {
  const image = event.currentTarget;
  if (!image.dataset.fallbackApplied) {
    image.dataset.fallbackApplied = "true";
    image.src = avatarPlaceholder;
  }
}

function StatCard({ label, value, icon, hint, extra }) {
  return (
    <article className={styles.statCard}>
      <div className={styles.statTop}>
        <span className={styles.statLabel}>{label}</span>
        <span className={styles.statIcon}>
          <span className="material-symbols-outlined">{icon}</span>
        </span>
      </div>
      <p className={styles.statValue}>{value.toLocaleString()}</p>
      <div className={styles.statFooter}>
        <span>{hint}</span>
        {extra}
      </div>
    </article>
  );
}

export default function AdminOverview() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const loadStats = useCallback(() => {
    setLoading(true);
    setError("");
    setReloadKey((value) => value + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    getAdminStats()
      .then((response) => {
        if (cancelled) return;
        setStats(response?.data || null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err?.message || "Failed to load dashboard stats");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  return (
    <div className={styles.overview}>
      <section className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>Admin dashboard</p>
          <h1>Overview</h1>
          <p className={styles.subtitle}>
            A quick pulse of the Tech Archive community.
          </p>
        </div>
        <button
          type="button"
          className={styles.refreshButton}
          onClick={loadStats}
          disabled={loading}
        >
          <span
            className={`material-symbols-outlined ${loading ? styles.spinning : ""}`}
          >
            refresh
          </span>
          Refresh
        </button>
      </section>

      {loading && !stats && (
        <div className={styles.stateBox}>
          <BtnLoader />
          <p>Loading dashboard…</p>
        </div>
      )}

      {error && !loading && (
        <div className={styles.stateBox}>
          <span className="material-symbols-outlined">error</span>
          <h2>Couldn&apos;t load the dashboard</h2>
          <p>{error}</p>
          <button type="button" className={styles.retryButton} onClick={loadStats}>
            Try again
          </button>
        </div>
      )}

      {stats && !error && (
        <>
          <section className={styles.statsGrid} aria-label="Community statistics">
            <StatCard
              label="Total users"
              value={stats.totalUsers}
              icon="group"
              hint="Registered accounts"
            />
            <StatCard
              label="New registrations"
              value={stats.newUsers}
              icon="person_add"
              hint={`Joined in the last ${stats.newUsersWindowDays} days`}
            />
            <StatCard
              label="Active posts"
              value={stats.totalPosts}
              icon="article"
              hint="Visible on Tech Archive"
              extra={
                stats.deletedPosts > 0 ? (
                  <Link
                    to="/admin/posts?status=deleted"
                    className={styles.deletedLink}
                  >
                    {stats.deletedPosts} deleted
                  </Link>
                ) : null
              }
            />
          </section>

          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <h2>Recent registrations</h2>
                <p>The newest accounts to join Tech Archive.</p>
              </div>
              <Link to="/admin/posts" className={styles.manageLink}>
                Manage posts
                <span className="material-symbols-outlined">arrow_forward</span>
              </Link>
            </div>

            {stats.recentUsers.length === 0 ? (
              <div className={styles.emptyState}>
                <span className="material-symbols-outlined">group</span>
                <h3>No registrations yet</h3>
                <p>New accounts will appear here as people join.</p>
              </div>
            ) : (
              <ul className={styles.userList}>
                {stats.recentUsers.map((user) => (
                  <li key={user.id} className={styles.userRow}>
                    <div className={styles.userIdentity}>
                      <img
                        src={user.avatar || avatarPlaceholder}
                        alt=""
                        className={styles.avatar}
                        onError={handleAvatarError}
                      />
                      <div className={styles.userNames}>
                        <span className={styles.displayName}>
                          {user.displayname}
                        </span>
                        <span className={styles.username}>@{user.username}</span>
                      </div>
                    </div>

                    <span
                      className={`${styles.verifiedBadge} ${
                        user.emailVerified ? styles.verified : styles.unverified
                      }`}
                    >
                      <span className="material-symbols-outlined">
                        {user.emailVerified ? "check_circle" : "schedule"}
                      </span>
                      {user.emailVerified ? "Verified" : "Unverified"}
                    </span>

                    <time
                      className={styles.joinedDate}
                      dateTime={user.createdAt}
                    >
                      Joined {formatDate(user.createdAt)}
                    </time>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
