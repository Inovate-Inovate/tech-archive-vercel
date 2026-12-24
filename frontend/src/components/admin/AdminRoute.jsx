import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import BtnLoader from "../loaders/btnLoader";
import { getCurrentUser } from "../../utils/api";
import { cacheAuthRole } from "../../utils/auth";
import styles from "./AdminRoute.module.css";

export default function AdminRoute({ children }) {
  const [state, setState] = useState(() =>
    localStorage.getItem("auth_token") ? "checking" : "unauthenticated"
  );
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!localStorage.getItem("auth_token")) return undefined;

    let cancelled = false;

    getCurrentUser()
      .then((response) => {
        if (cancelled) return;
        const role = response?.data?.role;
        cacheAuthRole(role);
        setState(role === "ADMIN" ? "authorized" : "forbidden");
      })
      .catch((err) => {
        if (cancelled) return;
        // authFetch handles 401 by clearing the token and redirecting to login.
        if (!localStorage.getItem("auth_token")) return;
        setError(err?.message || "We couldn't verify your access right now.");
        setState("error");
      });

    return () => {
      cancelled = true;
    };
  }, [attempt]);

  if (state === "unauthenticated") {
    return <Navigate to="/login" replace />;
  }

  if (state === "checking") {
    return (
      <div className={styles.centerPage}>
        <BtnLoader />
        <p>Checking access…</p>
      </div>
    );
  }

  if (state === "forbidden") {
    return (
      <div className={styles.centerPage}>
        <div className={styles.messageCard}>
          <span className="material-symbols-outlined">lock</span>
          <h1>Admins only</h1>
          <p>
            This area is limited to Tech Archive administrators. Your account
            doesn&apos;t have access to the dashboard.
          </p>
          <Link to="/feed" className={styles.backButton}>
            <span className="material-symbols-outlined">arrow_back</span>
            Back to feed
          </Link>
        </div>
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className={styles.centerPage}>
        <div className={styles.messageCard}>
          <span className="material-symbols-outlined">cloud_off</span>
          <h1>Couldn&apos;t load the dashboard</h1>
          <p>{error}</p>
          <div className={styles.messageActions}>
            <button
              type="button"
              className={styles.backButton}
              onClick={() => {
                setState("checking");
                setError("");
                setAttempt((value) => value + 1);
              }}
            >
              <span className="material-symbols-outlined">refresh</span>
              Try again
            </button>
            <Link to="/feed" className={styles.secondaryLink}>
              Back to feed
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
