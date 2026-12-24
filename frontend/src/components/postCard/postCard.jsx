import styles from "./postCard.module.css";
import thumbnail_placeholder from "../../assets/other_images/thumbnail_placeholder.jpeg";
import avatarFallback from "../../assets/avatars/avatar_placeholder.svg";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { bookmarker } from "../../utils/api";
import { formatRelativeTime } from "../../utils/postUtils";
import Alert from "../alertPopUP/alertPopUp.jsx";

function handleAvatarError(e) {
  const img = e.currentTarget;
  if (!img.dataset.fallbackApplied) {
    img.dataset.fallbackApplied = "true";
    img.src = avatarFallback;
  }
}

function truncateTag(tag, maxLength = 6) {
  const text = String(tag);
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength)}...`;
}

function PostCard({
  postID,
  title = "AGAIN THIS IS KINDA LONG TITLE JUST TO CHECK HOW THE ",
  author = "Author",
  createdAt = "",
  thumbnail = thumbnail_placeholder,
  profilePic = avatarFallback,
  tags = ["tag1", "tag2"],
  bookmarked = false,
}) {
  //Stripping short the title if its too long (just to display on the card)
  if (title.length > 48) {
    title = title.slice(0, 48) + "...";
  }

  const uploadTime = formatRelativeTime(createdAt) || "Recently";

  const navigate = useNavigate();
  const thumbnailSrc = thumbnail || thumbnail_placeholder;
  const avatarSrc = profilePic || avatarFallback;

  //destructuring tags
  const tagsMarkup = (
    <>
      {tags.map((tag, index) => (
        <p key={index} className={styles.tag} title={`#${tag}`}>
          #{truncateTag(tag)}
        </p>
      ))}
    </>
  );

  //Handling bookmark
  const [isBookmarked, setIsBookmarked] = useState(Boolean(bookmarked));
  const [bookmarkBusy, setBookmarkBusy] = useState(false);
  const [alert, setAlert] = useState(null);

  useEffect(() => {
    setIsBookmarked(Boolean(bookmarked));
  }, [bookmarked]);

  useEffect(() => {
    if (!alert) return;
    const timer = setTimeout(() => setAlert(null), 3000);
    return () => clearTimeout(timer);
  }, [alert]);

  async function handleBookmarkClick(e) {
    e.stopPropagation();
    if (bookmarkBusy || !postID) return;

    setBookmarkBusy(true);
    try {
      const res = await bookmarker(postID);
      if (typeof res?.data?.bookmarked === "boolean") {
        setIsBookmarked(res.data.bookmarked);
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
  };

  return (
    <>
      {/*Thumbnail*/}
      <div className={styles.container} onClick={()=>navigate(`/post/${postID}`)}>
        <img src={thumbnailSrc} className={styles.thumbnail} alt={title} />

        {/*Post Description*/}
        <div className={styles.postDetailsContainer}>
          {/*Profile Pic*/}
          <div>
            <img src={avatarSrc} className={styles.profilePic} alt={author} onError={handleAvatarError} />
          </div>

          {/*Post Details*/}
          <div className={styles.postDetails}>
            {/*Title*/}
            <div className={styles.postTitle}>
              <p>{title}</p>
            </div>

            <div className={styles.authorAndTime}>
              {/*Author*/}
              <div className={styles.author}>
                <p>{author}</p>
              </div>

              {/*Upload time*/}
              <div className={styles.uploadTime}>
                <p>{uploadTime}</p>
              </div>
            </div>

            {/*Tags and save*/}
            <div className={styles.tagsAndSave}>
              <div className={styles.tagContainer}> {tagsMarkup} </div>

              <span
                className={`material-symbols-outlined icon ${styles.bookmarkIcon} ${
                  isBookmarked ? "filled" : ""
                }`}
                onClick={handleBookmarkClick}
              >
                bookmark
              </span>
            </div>
          </div>
        </div>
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
};

export default PostCard;
