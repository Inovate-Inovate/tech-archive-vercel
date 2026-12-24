import styles from "./postDetails.module.css";
import Tag from "../tag/tag.jsx";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { formatPostDate } from "../../utils/postUtils";
import avatarFallback from "../../assets/avatars/avatar_placeholder.svg";
import { bookmarker } from "../../utils/api";
import Alert from "../alertPopUP/alertPopUp.jsx";

function handleAvatarError(e) {
  const img = e.currentTarget;
  if (!img.dataset.fallbackApplied) {
    img.dataset.fallbackApplied = "true";
    img.src = avatarFallback;
  }
}

export default function PostDetails({
  postID = "",
  title = "No title",
  tags = [],
  author = {},
  createdAt = "",
  bookmarked = false,
  showLeftSidebar,
}) {
  // Handling Bookmarks
  const [bookmarkedState, setBookmarkedState] = useState(Boolean(bookmarked));
  const [bookmarkBusy, setBookmarkBusy] = useState(false);
  const [alert, setAlert] = useState(null);

  useEffect(() => {
    setBookmarkedState(Boolean(bookmarked));
  }, [bookmarked]);

  useEffect(() => {
    if (!alert) return;
    const timer = setTimeout(() => setAlert(null), 3000);
    return () => clearTimeout(timer);
  }, [alert]);

  async function handleBookmarkClick() {
    if (bookmarkBusy || !postID) return;

    setBookmarkBusy(true);
    try {
      const res = await bookmarker(postID);
      if (typeof res?.data?.bookmarked === "boolean") {
        setBookmarkedState(res.data.bookmarked);
        setAlert({
          type: "success",
          msg: res.data.bookmarked ? "Post bookmarked" : "Bookmark removed",
        });
      }
    } catch (err) {
      console.error("Failed to update bookmark:", err?.message || err);
      setAlert({
        type: "error",
        msg: err?.message || "Failed to update bookmark",
      });
    } finally {
      setBookmarkBusy(false);
    }
  }

  const navigate = useNavigate();

  return (
    <>
      <div className={styles.container}>
        <div className={styles.backAndToc}>
          <div
            className={styles.backToFeed}
            onClick={() => {
              navigate("/feed");
            }}
          >
            <span className="material-symbols-outlined">arrow_back</span>
            <span>Back to Feed</span>
          </div>
          <div className={styles.viewAllSections} onClick={showLeftSidebar}>
            <span className="material-symbols-outlined">toc</span>
            <span>View all Sections</span>
          </div>
        </div>

        <div className={styles.postTitle}>
          <span>{title}</span>
        </div>

        <div className={styles.tagsAndBookmark}>
          <span className={styles.tags}>
            {tags.map((tag, index) => {
              return (
                <Tag key={index} label={tag.tags.name} removeable={false} />
              );
            })}
          </span>
          <span
            className={`material-symbols-outlined icon ${bookmarkedState ? "filled" : ""}`}
            id={styles.bookmark}
            onClick={handleBookmarkClick}
          >
            bookmark
          </span>
        </div>

        <div className={styles.authorsContainer}>
          <span className={styles.authorLabel}>Author -</span>
          <div className={styles.authors}>
            <div className={styles.author} onClick={() => author?.username && navigate(`/profile/${author.username}`)}>
              <img
                className={styles.profilePic}
                src={author.avatar || avatarFallback}
                alt={author.displayname || author.username || "Author"}
                onError={handleAvatarError}
              />

              <label className={styles.authorName}>
                {author.displayname || author.username}
              </label>
            </div>

            {/* <div className={styles.author}>
              <img
                className={styles.profilePic}
                src="https://miro.medium.com/v2/resize:fit:1024/format:webp/1*exDGqMaZUl3giVsakNotWg.jpeg"
              />
              <label className={styles.authorName}>Ishaan Shukla</label>
            </div> */}
          </div>
        </div>

        {/* Post Date */}
        {createdAt && (
          <div className={styles.relativeDate}>
            <span>Posted on {formatPostDate(createdAt)}</span>
          </div>
        )}
      </div>
      {alert && (
        <Alert
          type={alert.type}
          msg={alert.msg}
          handleCloseClick={() => setAlert(null)}
        />
      )}
    </>
  );
}
