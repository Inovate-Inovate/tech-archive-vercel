import { useCallback, useEffect, useRef, useState } from "react";

import NavWithSearch from "../components/navAndSearchBar/navAndSearchBar";
import PostCard from "../components/postCard/postCard";
import SideMenuFixed from "../components/sideMenu/sideMenuFixed";
import Alert from "../components/alertPopUP/alertPopUp.jsx";
import BtnLoader from "../components/loaders/btnLoader.jsx";

import { getPosts } from "../utils/api";
import styles from "./feed.module.css";

export default function FeedPage() {
  const observerElementRef = useRef(null);

  const loadingRef = useRef(false);
  const hasMoreRef = useRef(true);
  const pageRef = useRef(1);
  const feedRef = useRef(null);
  const timeoutRef = useRef(null);
  
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState(null);
  const [alert, setAlert] = useState(null);
  
  //these have been uplifted to lock the scroll when they are open
  //side menu visibility state
  const [sideMenuToggleVisible, setSideMenuToggleVisible] = useState(false);
  //sort dialog box state
  const [sortDialogOpen, setSortDialogOpen] = useState(false);

  /////////////////////////////
  // Alerts
  /////////////////////////////

  const showAlert = (type, msg) => {
    setAlert({ type, msg });

    clearTimeout(timeoutRef.current);

    timeoutRef.current = setTimeout(() => {
      setAlert(null);
    }, 3000);
  };

  const closeAlert = () => {
    setAlert(null);
  };

  useEffect(() => {
    return () => {
      clearTimeout(timeoutRef.current);
    };
  }, []);

  /////////////////////////////
  // Load posts
  /////////////////////////////

  const loadPosts = useCallback(async () => {
    // Prevent simultaneous requests or requests after the final page.
    if (loadingRef.current || !hasMoreRef.current) {
      return;
    }

    loadingRef.current = true;
    setLoading(true);
    setError(null);

    try {
      const currentPage = pageRef.current;

      const response = await getPosts(currentPage);
      const newPosts = Array.isArray(response?.data) ? response.data : [];
      const pagination = response?.pagination || null;

      if (newPosts.length > 0) {
        setPosts((previousPosts) => {
          const seen = new Set(previousPosts.map((post) => post.id));
          const uniquePosts = newPosts.filter((post) => !seen.has(post.id));
          return [...previousPosts, ...uniquePosts];
        });
        pageRef.current += 1;
      }

      const nextHasMore =
        newPosts.length > 0 &&
        (typeof pagination?.hasNext === "boolean" ? pagination.hasNext : true);

      hasMoreRef.current = nextHasMore;
      setHasMore(nextHasMore);
    } catch (err) {
      const message =
        err?.message ||
        (typeof err === "string" ? err : "Failed to load posts");

      setError(message);
      showAlert("error", message);
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, []);

  const retryLoad = () => {
    if (loadingRef.current) return;
    setError(null);
    loadPosts();
  };

  /////////////////////////////
  // Initial load
  /////////////////////////////

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  /////////////////////////////
  // Intersection observer
  /////////////////////////////

  useEffect(() => {
    // Wait for the current request to finish.
    if (loading || !hasMore || error) {
      return;
    }

    const observerElement = observerElementRef.current;

    if (!observerElement) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          return;
        }

        // loadPosts contains its own duplicate-request guard.
        loadPosts();
      },
      {
        // Use the browser viewport as the scroll container.
        root: null,

        // Fetch before the user reaches the exact bottom.
        rootMargin: "200px 0px",
        threshold: 0.1,
      }
    );

    observer.observe(observerElement);

    return () => {
      observer.disconnect();
    };
  }, [loading, hasMore, error, loadPosts]);

  /////////////////////////////
  // Body scroll lock
  /////////////////////////////

  useEffect(() => {
    document.body.style.overflow = (sideMenuToggleVisible || sortDialogOpen)
      ? "hidden"
      : "auto";

    return () => {
      document.body.style.overflow = "auto";
    };
  }, [sideMenuToggleVisible, sortDialogOpen]);

  /////////////////////////////
  // Render
  /////////////////////////////

  const initialLoading = loading && posts.length === 0;
  const loadingMore = loading && posts.length > 0;
  const initialError = error && posts.length === 0;
  const noPosts =
    !loading &&
    !error &&
    posts.length === 0 &&
    !hasMore;

  return (
    <>
      {alert && (
        <Alert
          type={alert.type}
          msg={alert.msg}
          handleCloseClick={closeAlert}
        />
      )}

      <NavWithSearch
        className={styles.navWithSearch}
        sideMenuVisible={sideMenuToggleVisible}
        setSideMenuVisible={setSideMenuToggleVisible}
        selectedOption="home"
        sortDialogOpen={sortDialogOpen}
        setSortDialogOpen={setSortDialogOpen}
      />

      <div
        className={`${styles.feedBody} ${
          sideMenuToggleVisible ? "darkenPage" : ""
        }`}
      >
        <SideMenuFixed
          className={styles.sideMenuFixed}
          selectedOption="home"
        />

        <div className={styles.feed} ref={feedRef}>
          {initialLoading && <BtnLoader />}

          {initialError && (
            <div className={styles.errorState}>
              <h2>{error}</h2>
              <button type="button" className={styles.retryButton} onClick={retryLoad}>
                Try again
              </button>
            </div>
          )}

          {noPosts && <h2>No posts yet.</h2>}

          {posts.map((post) => (
            <PostCard
              key={post.id}
              postID={post.id}
              title={post.title}
              createdAt={post.createdAt}
              thumbnail={post.image}
              author={post.author?.username}
              profilePic={post.author?.avatar}
              tags={post.tags}
              bookmarked={Boolean(post.bookmarked)}
            />
          ))}

          {/* Intersection observer sentinel */}
          {hasMore && !initialError && !error && (
            <div
              ref={observerElementRef}
              className={styles.observer}
              aria-hidden="true"
            ></div>
          )}

          {error && posts.length > 0 && !loading && (
            <div className={styles.loadMoreError}>
              <span>{error}</span>
              <button type="button" className={styles.retryButton} onClick={retryLoad}>
                Try again
              </button>
            </div>
          )}
        </div>
        {loadingMore && (
          <div className={styles.infiniteLoader}>
            <BtnLoader />
          </div>
        )}

          {!hasMore && posts.length > 0 && (
            <div className={styles.endMessage}>
             <> Reached the end :) </>
            </div>
          )}

      </div>
    </>
  );
}