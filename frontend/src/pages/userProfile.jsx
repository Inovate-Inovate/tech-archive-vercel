import Button from "../components/buttons/button";
import NavWithSearch from "../components/navAndSearchBar/navAndSearchBar";
import styles from "./userProfile.module.css";
import githubLogo from "../assets/logos/github.svg";
import PostCard from "../components/postCard/postCard";
import { useState, useEffect } from "react";
import noPosts from "../assets/graphics/noPosts1.svg";
import emailIcon from "../assets/graphics/email.svg";
import EditUsername from "../components/profilePageComponents/editUsername";
import avatarFallback from "../assets/avatars/avatar_placeholder.svg";
import { useParams } from "react-router-dom";
import { getUserProfile, getMyProfile, getUserPosts } from "../utils/api";

function handleAvatarError(e) {
  const img = e.currentTarget;
  if (!img.dataset.fallbackApplied) {
    img.dataset.fallbackApplied = "true";
    img.src = avatarFallback;
  }
}

export default function ProfilePage() {
  const { username } = useParams();
  const [profileData, setProfileData] = useState({});
  const [editAccess, setEditAccess] = useState(false);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [postsLoading, setPostsLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
      setLoading(true);
      setPosts([]);
      setProfileData({});
      setEditAccess(false);

      try {
        const response =
          username === "me"
            ? await getMyProfile()
            : await getUserProfile(username);
        if (cancelled) return;

        const data = response.data || {};
        setProfileData(data);
        setEditAccess(Boolean(data.edit_access));

        if (data.username) {
          setPostsLoading(true);
          try {
            const postsResponse = await getUserPosts(data.username);
            if (!cancelled) {
              setPosts(
                Array.isArray(postsResponse?.data)
                  ? postsResponse.data
                  : [],
              );
            }
          } catch (postErr) {
            console.error("Failed to load user posts:", postErr?.message || postErr);
          } finally {
            if (!cancelled) setPostsLoading(false);
          }
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Failed to load profile:", err?.message || err);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadProfile();
    return () => {
      cancelled = true;
    };
  }, [username]);

  const [sideMenuToggleVisible, setSideMenuToggleVisible] = useState(false);
  const [sortDialogOpen, setSortDialogOpen] = useState(false);
  /////////////////////////////
  // Body scroll lock
  /////////////////////////////

  useEffect(() => {
    document.body.style.overflow = (sideMenuToggleVisible || sortDialogOpen) ? "hidden" : "auto";

    return () => {
      document.body.style.overflow = "auto";
    };
  }, [sideMenuToggleVisible, sortDialogOpen]);

  //Edit username dialog
  const [editUsername, setEditUsername] = useState(false);

  const closeUsernameEditDialog = () => {
    editUsername ? setEditUsername(false) : setEditUsername(true);
  };

  const postCount = profileData._count?.posts ?? 0;

  return (
    <>
      <NavWithSearch
        className={styles.navWithSearch}
        sideMenuVisible={sideMenuToggleVisible}
        setSideMenuVisible={setSideMenuToggleVisible}
        selectedOption="you"
        sortDialogOpen={sortDialogOpen}
        setSortDialogOpen={setSortDialogOpen}
      />

      <div
        className={`${styles.bodyContainer} ${
          sideMenuToggleVisible ? "darkenPage" : ""
        }`}
      >
        {(editAccess && editUsername) && <EditUsername closeBtnFunction={closeUsernameEditDialog} username={profileData.username} dialogStateFunc={setEditUsername}/>}

        <div className={styles.userDetailsContainer}>
          <div className={styles.profilePic}>
            <img
              src={profileData.avatar || avatarFallback}
              onError={handleAvatarError}
              className={styles.avatarImage}
              alt={profileData.displayname || profileData.username || "User avatar"}
            />
          </div>
          <div className={styles.userData}>
            <div className={styles.displayName}>{profileData.displayname}</div>
            <div className={styles.userName}>
              @{profileData.username}
              {editAccess &&
              <span className={`material-symbols-outlined icon ${styles.editUsername}`} onClick={() => {setEditUsername(true)}}>edit</span>
              }</div>
            <div className={styles.links}>

              <Button variant="secondaryBlack" onClick={() => window.open(`${profileData.github}`, "_blank")}>
                <div className={styles.logoBg}>
                  <img src={githubLogo} className={styles.linkIcons} />
                </div>
                GitHub
              </Button>

              <Button variant="secondaryBlack" onClick={() => {window.location.href=`mailto:${profileData.email}?subject=With reference to your post on Tech Archive`}}>
                <div className={styles.emailIcon}>
                  <img src={emailIcon} className={styles.linkIcons} />
                </div>
                Email
              </Button>
            </div>
          </div>
        </div>

        {/* HR */}
        <div className={styles.hr}></div>

        {!loading && posts.length > 0 && (
          <div className={styles.feed}>
            {posts.map((post) => (
              <PostCard
                key={post.id}
                postID={post.id}
                title={post.title}
                createdAt={post.createdAt}
                thumbnail={post.coverImage}
                author={post.author?.username}
                profilePic={post.author?.avatar}
                tags={(post.tags || [])
                  .map((tagEntry) => tagEntry.tags?.name)
                  .filter(Boolean)}
                bookmarked={false}
              />
            ))}
          </div>
        )}

        {!loading && postsLoading && posts.length === 0 && (
          <p className={styles.noPostsLabel}>Loading projects...</p>
        )}

        {!loading && !postsLoading && posts.length === 0 && postCount === 0 && (
          <div className={styles.noPostsYet}>
            <img src={noPosts} className={styles.noPostGraphic}></img>
            <span className={styles.noPostsLabel}>No Projects Yet</span>
          </div>
        )}
      </div>
    </>
  );
}
