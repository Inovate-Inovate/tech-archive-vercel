//This one is collapseable, but uses the same CSS (why not)
import styles from "./leftSidebar.module.css";
import githubLogo from "../../../assets/logos/github.svg";
import { useNavigate } from "react-router-dom";
import avatarFallback from "../../../assets/avatars/avatar_placeholder.svg";

function handleAvatarError(e) {
  const img = e.currentTarget;
  if (!img.dataset.fallbackApplied) {
    img.dataset.fallbackApplied = "true";
    img.src = avatarFallback;
  }
}

export default function LeftSidebarToggle({
  className,
  selectedOption = "overview",
  closeBtnFunction,
  githubUrl = "",
  isCollab = false,
  author = {},
  sections = [],
  onSectionClick,
}) {
  const navigate = useNavigate();
  const authorName = author?.displayname || author?.username || "Unknown author";

  return (
    <>
      <div className={className}>
        <div className={styles.container}>
          {/* Subsections */}
          <div className={styles.subsectionContainer}>
            <div className={`${styles.close}`} onClick={closeBtnFunction}>
              <span className="material-symbols-outlined">close</span>
            </div>
            <div className={styles.subsectionLabel}>
              <label>Sections</label>
            </div>

            <div className={styles.subsectionOptionContainer}>
              {sections.map((section) => (
                <div
                  key={section.id}
                  className={`${styles.option} ${selectedOption === section.id ? styles.selected : ""}`}
                  onClick={() => onSectionClick?.(section.id)}
                >
                  <label className={styles.option_name}>{section.title}</label>
                </div>
              ))}
            </div>
          </div>

          {/* HR */}
          <div className={styles.hr}></div>

          {/* Github */}
          {githubUrl && (
            <a href={githubUrl} target="_blank" rel="noreferrer">
              <div className={styles.github}>
                <div className={styles.logoBg}>
                  <img src={githubLogo} className={styles.githubLogo} alt="GitHub" />
                </div>
                <p>Project Repository</p>
              </div>
            </a>
          )}

          {/* HR */}
          <div className={styles.hr}></div>

          {/* Collaborations */}
          <div className={styles.collaborations}>
            {isCollab && (
              <>
                <p className={styles.desc}>This project is a collaboration</p>
                <p className={styles.collabTitle}>Collaborators</p>

                <div className={styles.author}>
                  <img
                    className={styles.profilePic}
                    src={author?.avatar || avatarFallback}
                    alt={authorName}
                    onError={handleAvatarError}
                  />
                  <label className={styles.authorName}>{authorName}</label>
                </div>
              </>
            )}
            {!isCollab && (
              <>
                <p className={styles.desc}>This is a solo project</p>
                <p className={styles.collabTitle}>Author</p>

                <div
                  className={styles.author}
                  onClick={() => author?.username && navigate(`/profile/${author.username}`)}
                >
                  <img
                    className={styles.profilePic}
                    src={author?.avatar || avatarFallback}
                    alt={authorName}
                    onError={handleAvatarError}
                  />
                  <label className={styles.authorName}>{authorName}</label>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
