import styles from "./post.module.css";
import NavWithSearch from "../components/navAndSearchBar/navAndSearchBar";
// import Footer from "../components/footer/footer";
import LeftSidebar from "../components/postPageComps/leftSidebar/leftSidebar.jsx";
import LeftSidebarToggle from "../components/postPageComps/leftSidebar/leftSidebarToggle.jsx";
import PostDetails from "../components/postPageComps/postDetails.jsx";
import ContentBox from "../components/postPageComps/contentBox.jsx";
import Button from "../components/buttons/button.jsx";
import { useState, useEffect, useMemo } from "react";
import { useParams } from "react-router-dom";
import { viewpost } from "../utils/api.js";
import { parseMarkdownSections } from "../utils/postUtils.js";

export default function PostPage() {
  //extracting the post ID from the URL
  const { id } = useParams();

  //state for the post data
  const [postData, setPostData] = useState({});

  async function getPostData() {
    if (!id) return;

    try {
      const response = await viewpost(id);
      const data = response.data;
      setPostData(data);
    } catch (err) {
      console.error("Failed to load post:", err?.message || err);
    }
  }

  //effect to get the post data
  useEffect(() => {
    getPostData();
  }, [id]);

  const content = postData.content || "";
  const blocks = useMemo(() => parseMarkdownSections(content), [content]);
  const sections = useMemo(
    () => blocks.filter((block) => block.title),
    [blocks],
  );

  const [activeSectionId, setActiveSectionId] = useState("");

  useEffect(() => {
    if (sections.length > 0 && !sections.some((section) => section.id === activeSectionId)) {
      setActiveSectionId(sections[0].id);
    }
  }, [sections, activeSectionId]);

  const activeSectionIndex = sections.findIndex(
    (section) => section.id === activeSectionId,
  );

  function handleSectionClick(sectionId) {
    setActiveSectionId(sectionId);
    setShowLeftSidebar(false);
    setTimeout(() => {
      document
        .getElementById(sectionId)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 0);
  }

  //LeftSidebar is not collapsable and it is for >768px
  //LeftsidebarToggle is collapsable
  //Switching betwenn these two is handled by CSS media queries, so no worries about it here
  //below is the logic to open and close LeftSideBarToggle
  const [showLeftSidebar, setShowLeftSidebar] = useState(false);
  const handleViewAllSectionsClick = () => {
    setShowLeftSidebar(true);
  };
  const handleCloseLeftSidebar = () => {
    setShowLeftSidebar(false);
  };

  //Nav Bar Stuff
  //to darken the remaining page when the side menu toggle is open
  const [sideMenuToggleVisible, setSideMenuToggleVisible] = useState(false);
  const [sortDialogOpen, setSortDialogOpen] = useState(false);
  //prevent scroll when the side menu is open
  useEffect(() => {
    document.body.style.overflow = (sideMenuToggleVisible || sortDialogOpen)? "hidden" : "auto";
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [sideMenuToggleVisible, sortDialogOpen]);

  return (
    <>
      <div className={styles.container}>
        <NavWithSearch
          sideMenuVisible={sideMenuToggleVisible}
          setSideMenuVisible={setSideMenuToggleVisible}
          selectedOption={"home"}
          sortDialogOpen={sortDialogOpen}
          setSortDialogOpen={setSortDialogOpen}
        />
        <LeftSidebar
          className={styles.leftSideBar}
          selectedOption={activeSectionId || sections[0]?.id || "overview"}
          githubUrl={postData.githubUrl}
          author={postData.author || {}}
          sections={sections}
          onSectionClick={handleSectionClick}
        />
        {showLeftSidebar && (
          <LeftSidebarToggle
            className={styles.leftSideBarToggle}
            selectedOption={activeSectionId || sections[0]?.id || "overview"}
            closeBtnFunction={handleCloseLeftSidebar}
            githubUrl={postData.githubUrl}
            author={postData.author || {}}
            sections={sections}
            onSectionClick={handleSectionClick}
          />
        )}
        <PostDetails
          postID={id}
          title={postData.title}
          tags={postData.tags}
          author={postData.author || {}}
          createdAt={postData.createdAt}
          bookmarked={Boolean(postData.bookmarked)}
          content={postData.content}
          showLeftSidebar={handleViewAllSectionsClick}
        />
        <ContentBox
          content={content}
          blocks={blocks}
          activeSectionId={activeSectionId || sections[0]?.id || ""}
        />
        <div className={styles.navButtons}>
          {activeSectionIndex > 0 && (
            <Button
              variant="tertiaryWhite"
              onClick={() => {
                handleSectionClick(sections[activeSectionIndex - 1].id);
              }}
            >
              Previous
            </Button>
          )}

          {activeSectionIndex >= 0 && activeSectionIndex < sections.length - 1 && (
            <Button
              variant="tertiaryBlack"
              onClick={() => {
                handleSectionClick(sections[activeSectionIndex + 1].id);
              }}
            >
              Next Section
            </Button>
          )}
        </div>
      </div>
    </>
  );
}
