//searchBarSmall is a child component of this (NavWithSearch) component
//searchIcon click calls handleSearch on devices > 600px, but opens searchBar (handleSearchIconClick) on devices < 600px

//sideMenuToggle is also a child of this component
//rendering the navAndSearchBar will contain the side menu that is toggled using the hamburger icon


//sideMenuVisible , setSideMenuVisible prop guide ----->>
    // //to darken the remaining page when the side menu toggle is open
    // const [sideMenuToggleVisible, setSideMenuToggleVisible] = useState(false);
    // //prevent scroll when the side menu is open

    // useEffect( () => {
    //   document.body.style.overflow = sideMenuToggleVisible ? "hidden" : "auto";

    //   return () => {
    //     document.body.style.overflow = 'auto';
    //   };
    // }, [sideMenuToggleVisible]);

    // Then use the component something like this
    //  <NavWithSearch className={styles.navWithSearch} sideMenuVisible={sideMenuToggleVisible} setSideMenuVisible={setSideMenuToggleVisible}/>
    // This approach allows us to darken the remaining page when side meny toggle is open ---->>>
    // <div className={`${styles.feedBody} ${sideMenuToggleVisible ? styles.darken : ""}`}></div>


import { useEffect, useState } from "react";
import Button from "../buttons/button";
import PasswordField from "../passwordField/passwordField";
import styles from "./navAndSearchBar.module.css";
import techArchiveLogo from "../../assets/logos/tech_archive_logo.svg";
import SearchBarSmall from "./searchBarSmall.jsx";
import SideMenuToggle from "../sideMenu/sideMenuToggle.jsx";
import { Link } from "react-router-dom";
import Sort from "./sort/sort.jsx";
import { getMyProfile, getUserProfile } from "../../utils/api.js";
import { useNavigate } from "react-router-dom";

// Search & sort are hidden for the first deployment. The search bars, Sort
// dialog and their API helpers are kept intact — set this to true to bring
// the UI back in a later release.
const SHOW_SEARCH_AND_SORT = false;

export default function NavWithSearch({ className, sideMenuVisible, setSideMenuVisible, sortDialogOpen, setSortDialogOpen, selectedOption, withPostButton="true", sticky="true"}) {

  const navigate = useNavigate();
  //render Post button or not
  const showPostButton = withPostButton;
  const [searchQuery, setSearchQuery] = useState("");

  function clearSearchBar() {
    setSearchQuery("");
  }

  //Searching
  const [isSearching, setIsSearching] = useState(false);

  function handleSearch() {
    if (!searchQuery) {
      return;
    }

    setIsSearching(true);
  }

  //changing the searchbar UI for mobile devices
  const [onSmallDevice, setOnSmallDevice] = useState(window.innerWidth < 600);
  const [isSearchBarVisible, setIsSearchBarVisible] = useState(false);

  useEffect(() => {
    function handleResize() {
      setOnSmallDevice(window.innerWidth < 600);
    }

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  //open the searchbar for smaller devices
  function handleSearchIconClick() {
    setIsSearchBarVisible(true);
  }

  function handleLeftArrowClick() {
    setIsSearchBarVisible(false);
  }

  //toggling of the side menu (hamburger)
  //state has been uplifted to feed.jsx or the parent compnent to enable darkening of the screen when menu is open


  const showSideMenu = () => {
    setSideMenuVisible(true);
  }
  const hideSideMenu = () => {
    setSideMenuVisible(false)
  }
  
  const closeSortDialog = () => {
    sortDialogOpen ? setSortDialogOpen(false) : setSortDialogOpen(true);
  };


  //profile icon click
  async function handleProfileClick() {
    const response = await getMyProfile();
    const { username } = response.data;
    navigate(`/profile/me`);
  }
  
  return (
    <>
      <div className={className}>
        {SHOW_SEARCH_AND_SORT && sortDialogOpen && <Sort closeSortDialog={closeSortDialog}/>}
        <div className={`${styles.container} ${sticky ? styles.sticky : ""}`}>
          {/*searchbar for mobile devices ( < 600px ), visible when search icon is clicked*/}
          {SHOW_SEARCH_AND_SORT && isSearchBarVisible && onSmallDevice && (
            <SearchBarSmall
              searchQuery={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              handleSearch={handleSearch}
              clearSearchBar={clearSearchBar}
              isSearchBarVisible={isSearchBarVisible}
              hideSearchBar={handleLeftArrowClick}
              setSortDialogOpen={setSortDialogOpen}
            />
          )}

          {/*Parent searchbar component */}
          {!(isSearchBarVisible && onSmallDevice) && (
            <>
              <div className={styles.left}>
                <span className={`material-symbols-outlined icon`} onClick={showSideMenu}>menu</span>
                <span className={styles.brand}>
                  <img src={techArchiveLogo} alt="Tech Archive logo" className={styles.brandLogo} />
                  <h2 className={styles.title}>Tech Archive</h2>
                </span>
              </div>

              {SHOW_SEARCH_AND_SORT && (
              <div className={styles.center}>
                <div className={styles.searchBar}>
                  <input
                    type="text"
                    placeholder="Search Projects"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  ></input>

                  {/*Close Button (hide permanently on small screens)*/}
                  {searchQuery && !onSmallDevice && (
                    <span
                      onClick={clearSearchBar}
                      className={`material-symbols-outlined icon`}
                      id={styles.closeBtn}
                    >
                      close
                    </span>
                  )}

                  {/*Search Icon*/}
                  <span
                    className={`material-symbols-outlined icon`}
                    id={styles.searchIcon}
                    onClick={
                      onSmallDevice ? handleSearchIconClick : handleSearch
                    }
                  >
                    search
                  </span>
                  {isSearching && <p>Searching for {searchQuery}</p>}
                </div>
                <span className={`material-symbols-outlined icon`} onClick={(e) => {setSortDialogOpen(true)}}>sort</span>
              </div>
              )}

              <div className={styles.right}>
                {showPostButton && <Link to={"/create-post"}><Button variant="secondaryBlack" status="active">
                  <span className={`material-symbols-outlined icon`}>
                    add_2
                  </span>
                  Post
                </Button></Link> }

                
                <span className={`material-symbols-outlined icon`} onClick={handleProfileClick}>
                  account_circle
                </span>
                
              </div>
            </>
          )}
        </div>

        {sideMenuVisible && <SideMenuToggle
          className={styles.sideMenuToggle}
          selectedOption={selectedOption}
          closeBtnFunction={hideSideMenu}
        /> }
      </div>
    </>
  );
}
