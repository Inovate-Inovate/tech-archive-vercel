import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Alert from "../../components/alertPopUP/alertPopUp";
import BtnLoader from "../../components/loaders/btnLoader";
import ConfirmDialog from "../../components/admin/ConfirmDialog";
import avatarPlaceholder from "../../assets/avatars/avatar_placeholder.svg";
import thumbnailPlaceholder from "../../assets/other_images/thumbnail_placeholder.jpeg";
import {
  deleteAdminPost,
  getAdminPosts,
  getAdminStats,
  restoreAdminPost,
} from "../../utils/api";
import { formatDate, formatDateTime } from "../../utils/date";
import styles from "./AdminPosts.module.css";

const PAGE_SIZE = 10;

function handleImageError(fallback) {
  return (event) => {
    const image = event.currentTarget;
    if (!image.dataset.fallbackApplied) {
      image.dataset.fallbackApplied = "true";
      image.src = fallback;
    }
  };
}

function shortenTitle(title, maxLength = 52) {
  if (!title || title.length <= maxLength) return title;
  return `${title.slice(0, maxLength - 1).trimEnd()}…`;
}

export default function AdminPosts() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawStatus = searchParams.get("status");
  const status = rawStatus === "deleted" ? "deleted" : "active";
  const parsedPage = Number.parseInt(searchParams.get("page") || "1", 10);
  const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const rawSearch = searchParams.get("search") || "";
  const search = rawSearch.trim();

  const [searchInput, setSearchInput] = useState(rawSearch);
  const [posts, setPosts] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [alert, setAlert] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [restoringId, setRestoringId] = useState(null);
  const alertTimerRef = useRef(null);

  // Keep the input in sync when the URL changes (back/forward, clear, etc.).
  const [syncedRawSearch, setSyncedRawSearch] = useState(rawSearch);
  if (rawSearch !== syncedRawSearch) {
    setSyncedRawSearch(rawSearch);
    setSearchInput(rawSearch);
  }

  // Every new query starts in a loading state before the effect fetches it.
  const queryKey = `${status}|${page}|${search}|${reloadKey}`;
  const [syncedQueryKey, setSyncedQueryKey] = useState(queryKey);
  if (queryKey !== syncedQueryKey) {
    setSyncedQueryKey(queryKey);
    setLoading(true);
    setError("");
  }

  const showAlert = useCallback((type, msg) => {
    setAlert({ type, msg });
    clearTimeout(alertTimerRef.current);
    alertTimerRef.current = setTimeout(() => setAlert(null), 4000);
  }, []);

  useEffect(() => {
    return () => clearTimeout(alertTimerRef.current);
  }, []);

  const updateParams = useCallback(
    (updates, options = {}) => {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          Object.entries(updates).forEach(([key, value]) => {
            if (value === null || value === undefined || value === "") {
              next.delete(key);
            } else {
              next.set(key, String(value));
            }
          });
          return next;
        },
        options
      );
    },
    [setSearchParams]
  );

  // Debounce typing into the search parameter.
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === search) return undefined;

    const timer = setTimeout(() => {
      updateParams({ search: trimmed || null, page: null }, { replace: true });
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput, search, updateParams]);

  useEffect(() => {
    let cancelled = false;

    getAdminPosts({ status, page, limit: PAGE_SIZE, search })
      .then((response) => {
        if (cancelled) return;
        const payload = response?.data || {};
        const nextPosts = Array.isArray(payload.posts) ? payload.posts : [];
        const nextPagination = payload.pagination || null;

        if (
          nextPosts.length === 0 &&
          nextPagination?.totalPages > 0 &&
          page > nextPagination.totalPages
        ) {
          updateParams(
            {
              page:
                nextPagination.totalPages > 1 ? nextPagination.totalPages : null,
            },
            { replace: true }
          );
          return;
        }

        setPosts(nextPosts);
        setPagination(nextPagination);
      })
      .catch((err) => {
        if (cancelled) return;
        setPosts([]);
        setPagination(null);
        setError(err?.message || "Failed to load posts");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [status, page, search, reloadKey, updateParams]);

  useEffect(() => {
    let cancelled = false;

    getAdminStats()
      .then((response) => {
        if (!cancelled) setStats(response?.data || null);
      })
      .catch(() => {
        // Counts are supplementary; the posts list remains usable if this fails.
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  function handleStatusChange(nextStatus) {
    if (nextStatus === status) return;
    updateParams({
      status: nextStatus === "deleted" ? "deleted" : null,
      page: null,
    });
  }

  function handleSearchSubmit(event) {
    event.preventDefault();
    updateParams({ search: searchInput.trim() || null, page: null }, { replace: true });
  }

  function clearSearch() {
    setSearchInput("");
    updateParams({ search: null, page: null }, { replace: true });
  }

  function handlePageChange(nextPage) {
    updateParams({ page: nextPage > 1 ? nextPage : null });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const closeDeleteDialog = useCallback(() => {
    setDeleteTarget(null);
    setDeleteError("");
  }, []);

  async function handleConfirmDelete() {
    if (!deleteTarget) return;

    setDeleting(true);
    setDeleteError("");

    try {
      await deleteAdminPost(deleteTarget.id);
      const title = shortenTitle(deleteTarget.title);
      const wasLastOnPage = posts.length === 1 && page > 1;

      setDeleteTarget(null);
      showAlert("success", `"${title}" moved to Deleted. You can restore it anytime.`);

      if (wasLastOnPage) {
        updateParams({ page: page - 1 > 1 ? page - 1 : null }, { replace: true });
      }
      setReloadKey((value) => value + 1);
    } catch (err) {
      setDeleteError(err?.message || "Failed to delete post");
    } finally {
      setDeleting(false);
    }
  }

  async function handleRestore(post) {
    setRestoringId(post.id);

    try {
      await restoreAdminPost(post.id);
      const title = shortenTitle(post.title);
      const wasLastOnPage = posts.length === 1 && page > 1;

      showAlert("success", `"${title}" is live again.`);

      if (wasLastOnPage) {
        updateParams({ page: page - 1 > 1 ? page - 1 : null }, { replace: true });
      }
      setReloadKey((value) => value + 1);
    } catch (err) {
      showAlert("error", err?.message || "Failed to restore post");
    } finally {
      setRestoringId(null);
    }
  }

  const isDeletedView = status === "deleted";
  const activeCount = stats?.totalPosts;
  const deletedCount = stats?.deletedPosts;
  const startItem =
    pagination && pagination.totalPosts > 0
      ? (pagination.page - 1) * pagination.limit + 1
      : 0;
  const endItem =
    pagination && pagination.totalPosts > 0
      ? Math.min(pagination.page * pagination.limit, pagination.totalPosts)
      : 0;

  return (
    <div className={styles.postsPage}>
      {alert && (
        <Alert
          type={alert.type}
          msg={alert.msg}
          handleCloseClick={() => setAlert(null)}
        />
      )}

      <section className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>Moderation</p>
          <h1>Posts</h1>
          <p className={styles.subtitle}>
            Review everything published on Tech Archive. Deleted posts stay
            recoverable.
          </p>
        </div>
      </section>

      <section className={styles.managementPanel}>
        <div className={styles.toolbar}>
          <div className={styles.tabs} role="tablist" aria-label="Post status">
            <button
              type="button"
              role="tab"
              aria-selected={!isDeletedView}
              className={`${styles.tab} ${!isDeletedView ? styles.activeTab : ""}`}
              onClick={() => handleStatusChange("active")}
            >
              Active
              {activeCount !== undefined && (
                <span className={styles.countBadge}>{activeCount}</span>
              )}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isDeletedView}
              className={`${styles.tab} ${isDeletedView ? styles.activeTab : ""}`}
              onClick={() => handleStatusChange("deleted")}
            >
              Deleted
              {deletedCount !== undefined && (
                <span className={styles.countBadge}>{deletedCount}</span>
              )}
            </button>
          </div>

          <form className={styles.searchForm} onSubmit={handleSearchSubmit}>
            <span className={`material-symbols-outlined ${styles.searchIcon}`}>
              search
            </span>
            <input
              type="text"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by title or author"
              aria-label="Search posts by title or author"
              maxLength={100}
            />
            {searchInput && (
              <button
                type="button"
                className={styles.clearSearch}
                onClick={clearSearch}
                aria-label="Clear search"
                title="Clear search"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            )}
          </form>
        </div>

        {error && !loading ? (
          <div className={styles.stateBox}>
            <span className="material-symbols-outlined">error</span>
            <h2>Couldn&apos;t load posts</h2>
            <p>{error}</p>
            <button
              type="button"
              className={styles.retryButton}
              onClick={() => setReloadKey((value) => value + 1)}
            >
              Try again
            </button>
          </div>
        ) : loading ? (
          <div className={styles.stateBox}>
            <BtnLoader />
            <p>Loading posts…</p>
          </div>
        ) : posts.length === 0 ? (
          <div className={styles.stateBox}>
            <span className="material-symbols-outlined">
              {search ? "search_off" : isDeletedView ? "restore_from_trash" : "article"}
            </span>
            <h2>
              {search
                ? "No posts found"
                : isDeletedView
                  ? "No deleted posts"
                  : "No posts yet"}
            </h2>
            <p>
              {search
                ? `Nothing matched "${search}". Try a different title or author.`
                : isDeletedView
                  ? "Posts you delete will appear here and can be restored."
                  : "Posts created by the community will appear here."}
            </p>
            {search && (
              <button type="button" className={styles.retryButton} onClick={clearSearch}>
                Clear search
              </button>
            )}
          </div>
        ) : (
          <>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Post</th>
                    <th>Author</th>
                    <th>Tags</th>
                    <th>{isDeletedView ? "Deleted" : "Published"}</th>
                    <th className={styles.actionsHead}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {posts.map((post) => {
                    const tags = post.tags || [];
                    const isRestoring = restoringId === post.id;

                    return (
                      <tr key={post.id}>
                        <td data-label="Post">
                          <div className={styles.postCell}>
                            <img
                              src={post.coverImage || thumbnailPlaceholder}
                              alt=""
                              className={styles.thumbnail}
                              onError={handleImageError(thumbnailPlaceholder)}
                            />
                            <div className={styles.postText}>
                              <span className={styles.postTitle}>{post.title}</span>
                              <span className={styles.postMeta}>
                                Published {formatDate(post.createdAt)}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td data-label="Author">
                          <div className={styles.authorCell}>
                            <img
                              src={post.author?.avatar || avatarPlaceholder}
                              alt=""
                              className={styles.avatar}
                              onError={handleImageError(avatarPlaceholder)}
                            />
                            <div className={styles.authorText}>
                              <span className={styles.authorName}>
                                {post.author?.displayname || "Unknown author"}
                              </span>
                              <span className={styles.authorUsername}>
                                @{post.author?.username || "unknown"}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td data-label="Tags">
                          <div className={styles.tagList}>
                            {tags.length === 0 ? (
                              <span className={styles.noTags}>No tags</span>
                            ) : (
                              <>
                                {tags.slice(0, 2).map((tag) => (
                                  <span key={tag.id} className={styles.tag}>
                                    {tag.name}
                                  </span>
                                ))}
                                {tags.length > 2 && (
                                  <span
                                    className={styles.moreTags}
                                    title={tags
                                      .slice(2)
                                      .map((tag) => tag.name)
                                      .join(", ")}
                                  >
                                    +{tags.length - 2}
                                  </span>
                                )}
                              </>
                            )}
                          </div>
                        </td>

                        <td data-label={isDeletedView ? "Deleted" : "Published"}>
                          {isDeletedView ? (
                            <div className={styles.deletedMeta}>
                              <time dateTime={post.deletedAt}>
                                {formatDateTime(post.deletedAt)}
                              </time>
                              <span>
                                by{" "}
                                {post.deletedBy
                                  ? `@${post.deletedBy.username}`
                                  : "a removed account"}
                              </span>
                            </div>
                          ) : (
                            <time
                              className={styles.publishedDate}
                              dateTime={post.createdAt}
                            >
                              {formatDate(post.createdAt)}
                            </time>
                          )}
                        </td>

                        <td data-label="Actions">
                          <div className={styles.rowActions}>
                            {isDeletedView ? (
                              <button
                                type="button"
                                className={styles.restoreButton}
                                onClick={() => handleRestore(post)}
                                disabled={isRestoring || restoringId !== null}
                              >
                                <span
                                  className={`material-symbols-outlined ${
                                    isRestoring ? styles.spinning : ""
                                  }`}
                                >
                                  {isRestoring ? "progress_activity" : "restore"}
                                </span>
                                {isRestoring ? "Restoring…" : "Restore"}
                              </button>
                            ) : (
                              <>
                                <Link
                                  to={`/post/${post.id}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className={styles.viewButton}
                                >
                                  <span className="material-symbols-outlined">
                                    open_in_new
                                  </span>
                                  View
                                </Link>
                                <button
                                  type="button"
                                  className={styles.deleteButton}
                                  onClick={() => {
                                    setDeleteError("");
                                    setDeleteTarget(post);
                                  }}
                                >
                                  <span className="material-symbols-outlined">
                                    delete
                                  </span>
                                  Delete
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className={styles.tableFooter}>
              <p className={styles.resultSummary}>
                Showing <strong>{startItem}</strong>–<strong>{endItem}</strong> of{" "}
                <strong>{pagination?.totalPosts ?? posts.length}</strong>{" "}
                {isDeletedView ? "deleted" : "active"}{" "}
                {(pagination?.totalPosts ?? posts.length) === 1 ? "post" : "posts"}
              </p>

              <div className={styles.pagination}>
                <button
                  type="button"
                  className={styles.pageButton}
                  onClick={() => handlePageChange(page - 1)}
                  disabled={!pagination?.hasPrevious}
                >
                  <span className="material-symbols-outlined">chevron_left</span>
                  Previous
                </button>
                <span className={styles.pageIndicator}>
                  Page {pagination?.page ?? page} of{" "}
                  {Math.max(pagination?.totalPages ?? 1, 1)}
                </span>
                <button
                  type="button"
                  className={styles.pageButton}
                  onClick={() => handlePageChange(page + 1)}
                  disabled={!pagination?.hasNext}
                >
                  Next
                  <span className="material-symbols-outlined">chevron_right</span>
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this post?"
        confirmLabel="Delete post"
        pendingLabel="Deleting…"
        pending={deleting}
        error={deleteError}
        onConfirm={handleConfirmDelete}
        onCancel={closeDeleteDialog}
      >
        <p>
          <strong>{deleteTarget?.title}</strong> will be hidden from feeds,
          search, profiles, and bookmarks.
        </p>
        <p>You can restore it later from the Deleted tab.</p>
      </ConfirmDialog>
    </div>
  );
}
