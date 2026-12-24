import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Alert from "../../components/alertPopUP/alertPopUp";
import BtnLoader from "../../components/loaders/btnLoader";
import ConfirmDialog from "../../components/admin/ConfirmDialog";
import {
  createAdminTags,
  deleteAdminTag,
  getAdminTags,
} from "../../utils/api";
import { formatDate } from "../../utils/date";
import styles from "./AdminTags.module.css";

const PAGE_SIZE = 10;
const MAX_BULK_TAGS = 100;

function parseBulkTags(value) {
  const seen = new Set();
  const names = [];

  value.split(/[\n,]+/).forEach((part) => {
    const name = part.trim().replace(/\s+/g, " ");
    if (!name) return;
    const key = name.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    names.push(name);
  });

  return names;
}

function shortenName(name, maxLength = 40) {
  if (!name || name.length <= maxLength) return name;
  return `${name.slice(0, maxLength - 1).trimEnd()}…`;
}

export default function AdminTags() {
  const [searchParams, setSearchParams] = useSearchParams();
  const parsedPage = Number.parseInt(searchParams.get("page") || "1", 10);
  const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const rawSearch = searchParams.get("search") || "";
  const search = rawSearch.trim();

  const [searchInput, setSearchInput] = useState(rawSearch);
  const [tags, setTags] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [alert, setAlert] = useState(null);
  const [bulkInput, setBulkInput] = useState("");
  const [adding, setAdding] = useState(false);
  const [bulkError, setBulkError] = useState("");
  const [bulkResult, setBulkResult] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const alertTimerRef = useRef(null);

  // Keep the input in sync when the URL changes (back/forward, clear, etc.).
  const [syncedRawSearch, setSyncedRawSearch] = useState(rawSearch);
  if (rawSearch !== syncedRawSearch) {
    setSyncedRawSearch(rawSearch);
    setSearchInput(rawSearch);
  }

  // Every new query starts in a loading state before the effect fetches it.
  const queryKey = `${page}|${search}|${reloadKey}`;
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

    getAdminTags({ page, limit: PAGE_SIZE, search })
      .then((response) => {
        if (cancelled) return;
        const payload = response?.data || {};
        const nextTags = Array.isArray(payload.tags) ? payload.tags : [];
        const nextPagination = payload.pagination || null;

        if (
          nextTags.length === 0 &&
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

        setTags(nextTags);
        setPagination(nextPagination);
      })
      .catch((err) => {
        if (cancelled) return;
        setTags([]);
        setPagination(null);
        setError(err?.message || "Failed to load tags");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [page, search, reloadKey, updateParams]);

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

  const parsedBulkTags = parseBulkTags(bulkInput);

  async function handleBulkSubmit(event) {
    event.preventDefault();

    if (parsedBulkTags.length === 0) {
      setBulkError("Add at least one tag name, separated by new lines or commas.");
      return;
    }
    if (parsedBulkTags.length > MAX_BULK_TAGS) {
      setBulkError(`You can add at most ${MAX_BULK_TAGS} tags at once.`);
      return;
    }

    setAdding(true);
    setBulkError("");
    setBulkResult(null);

    try {
      const response = await createAdminTags(
        parsedBulkTags.map((name) => ({ name }))
      );
      const payload = response?.data || {};
      const created = Array.isArray(payload.created) ? payload.created : [];
      const skipped = Array.isArray(payload.skipped) ? payload.skipped : [];

      setBulkResult({ created, skipped });
      setBulkInput("");

      if (created.length > 0 && skipped.length > 0) {
        showAlert(
          "info",
          `${created.length} tag${created.length === 1 ? "" : "s"} added, ${skipped.length} skipped.`
        );
      } else if (created.length > 0) {
        showAlert(
          "success",
          `${created.length} tag${created.length === 1 ? "" : "s"} added.`
        );
      } else {
        showAlert("info", "No new tags were added.");
      }

      if (created.length > 0) {
        setReloadKey((value) => value + 1);
      }
    } catch (err) {
      setBulkError(err?.message || "Failed to add tags");
    } finally {
      setAdding(false);
    }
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
      const response = await deleteAdminTag(deleteTarget.id);
      const name = shortenName(deleteTarget.name);
      const removedLinks = response?.data?.removedPostLinks ?? deleteTarget.postCount ?? 0;
      const wasLastOnPage = tags.length === 1 && page > 1;

      setDeleteTarget(null);
      showAlert(
        "success",
        `"${name}" deleted${
          removedLinks > 0
            ? ` and removed from ${removedLinks} post${removedLinks === 1 ? "" : "s"}`
            : ""
        }.`
      );

      if (wasLastOnPage) {
        updateParams({ page: page - 1 > 1 ? page - 1 : null }, { replace: true });
      }
      setReloadKey((value) => value + 1);
    } catch (err) {
      setDeleteError(err?.message || "Failed to delete tag");
    } finally {
      setDeleting(false);
    }
  }

  const startItem =
    pagination && pagination.totalTags > 0
      ? (pagination.page - 1) * pagination.limit + 1
      : 0;
  const endItem =
    pagination && pagination.totalTags > 0
      ? Math.min(pagination.page * pagination.limit, pagination.totalTags)
      : 0;

  return (
    <div className={styles.tagsPage}>
      {alert && (
        <Alert
          type={alert.type}
          msg={alert.msg}
          handleCloseClick={() => setAlert(null)}
        />
      )}

      <section className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>Taxonomy</p>
          <h1>Tags</h1>
          <p className={styles.subtitle}>
            Add tags in bulk or remove ones that are no longer needed.
          </p>
        </div>
      </section>

      <section className={styles.bulkPanel}>
        <div className={styles.bulkHeader}>
          <span className={styles.bulkIcon}>
            <span className="material-symbols-outlined">new_label</span>
          </span>
          <div>
            <h2>Add tags in bulk</h2>
            <p>
              Enter one tag per line or separate them with commas. Existing
              tags are skipped automatically.
            </p>
          </div>
        </div>

        <form className={styles.bulkForm} onSubmit={handleBulkSubmit}>
          <textarea
            value={bulkInput}
            onChange={(event) => {
              setBulkInput(event.target.value);
              if (bulkError) setBulkError("");
            }}
            placeholder={"Machine Learning, Rust\nWebAssembly\nOpen Source"}
            aria-label="Tag names to add"
            rows={4}
            disabled={adding}
          />

          {bulkError && (
            <p className={styles.formError} role="alert">
              {bulkError}
            </p>
          )}

          <div className={styles.bulkFooter}>
            <span className={styles.bulkCount}>
              {parsedBulkTags.length}{" "}
              {parsedBulkTags.length === 1 ? "tag" : "tags"} ready
              {parsedBulkTags.length > MAX_BULK_TAGS
                ? ` · limit is ${MAX_BULK_TAGS}`
                : ""}
            </span>
            <button
              type="submit"
              className={styles.primaryButton}
              disabled={adding || parsedBulkTags.length === 0}
            >
              {adding ? (
                <>
                  <span className={`material-symbols-outlined ${styles.spinning}`}>
                    progress_activity
                  </span>
                  Adding…
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined">add</span>
                  Add tags
                </>
              )}
            </button>
          </div>
        </form>

        {bulkResult && (bulkResult.created.length > 0 || bulkResult.skipped.length > 0) && (
          <div className={styles.bulkResult} role="status">
            {bulkResult.created.length > 0 && (
              <p className={styles.resultLine}>
                <span className="material-symbols-outlined">check_circle</span>
                Added{" "}
                <strong>{bulkResult.created.length}</strong>{" "}
                {bulkResult.created.length === 1 ? "tag" : "tags"}.
              </p>
            )}
            {bulkResult.skipped.length > 0 && (
              <>
                <p className={styles.resultLine}>
                  <span className="material-symbols-outlined">info</span>
                  Skipped <strong>{bulkResult.skipped.length}</strong>:
                </p>
                <ul className={styles.skippedList}>
                  {bulkResult.skipped.map((item, index) => (
                    <li key={`${item.name}-${index}`}>
                      <strong>{item.name}</strong> — {item.reason}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
      </section>

      <section className={styles.managementPanel}>
        <div className={styles.toolbar}>
          <div className={styles.toolbarTitle}>
            <h2>All tags</h2>
            {pagination && (
              <span className={styles.totalBadge}>{pagination.totalTags}</span>
            )}
          </div>

          <form className={styles.searchForm} onSubmit={handleSearchSubmit}>
            <span className={`material-symbols-outlined ${styles.searchIcon}`}>
              search
            </span>
            <input
              type="text"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search tags"
              aria-label="Search tags by name or slug"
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
            <h2>Couldn&apos;t load tags</h2>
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
            <p>Loading tags…</p>
          </div>
        ) : tags.length === 0 ? (
          <div className={styles.stateBox}>
            <span className="material-symbols-outlined">
              {search ? "search_off" : "label"}
            </span>
            <h2>{search ? "No tags found" : "No tags yet"}</h2>
            <p>
              {search
                ? `Nothing matched "${search}". Try a different name or slug.`
                : "Add your first tags using the bulk form above."}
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
                    <th>Tag</th>
                    <th>Posts</th>
                    <th>Created</th>
                    <th className={styles.actionsHead}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {tags.map((tag) => (
                    <tr key={tag.id}>
                      <td data-label="Tag">
                        <div className={styles.tagCell}>
                          <span className={styles.tagIcon}>
                            <span className="material-symbols-outlined">label</span>
                          </span>
                          <div className={styles.tagText}>
                            <span className={styles.tagName}>{tag.name}</span>
                            <span className={styles.tagSlug}>/{tag.slug}</span>
                            {tag.description && (
                              <span className={styles.tagDescription}>
                                {tag.description}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td data-label="Posts">
                        <span className={styles.postCount}>
                          {tag.postCount}
                          <span className={styles.postCountLabel}>
                            {tag.postCount === 1 ? " post" : " posts"}
                          </span>
                        </span>
                      </td>

                      <td data-label="Created">
                        <time className={styles.createdDate} dateTime={tag.createdAt}>
                          {formatDate(tag.createdAt)}
                        </time>
                      </td>

                      <td data-label="Actions">
                        <div className={styles.rowActions}>
                          <button
                            type="button"
                            className={styles.deleteButton}
                            onClick={() => {
                              setDeleteError("");
                              setDeleteTarget(tag);
                            }}
                          >
                            <span className="material-symbols-outlined">delete</span>
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className={styles.tableFooter}>
              <p className={styles.resultSummary}>
                Showing <strong>{startItem}</strong>–<strong>{endItem}</strong> of{" "}
                <strong>{pagination?.totalTags ?? tags.length}</strong>{" "}
                {(pagination?.totalTags ?? tags.length) === 1 ? "tag" : "tags"}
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
        title="Delete this tag?"
        confirmLabel="Delete tag"
        pendingLabel="Deleting…"
        pending={deleting}
        error={deleteError}
        onConfirm={handleConfirmDelete}
        onCancel={closeDeleteDialog}
      >
        <p>
          <strong>{deleteTarget?.name}</strong> will be permanently deleted and
          removed from{" "}
          {deleteTarget?.postCount === 1
            ? "1 post"
            : `${deleteTarget?.postCount ?? 0} posts`}.
        </p>
        <p>This action cannot be undone.</p>
      </ConfirmDialog>
    </div>
  );
}
