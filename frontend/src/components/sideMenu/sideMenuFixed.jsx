import { Link, useNavigate } from "react-router-dom"
import styles from "./sideMenuFixed.module.css"
import useIsAdmin from "../../hooks/useIsAdmin"

export default function SideMenuFixed({ className, selectedOption }) {
    const navigate = useNavigate();
    const isAdmin = useIsAdmin();

    function handleLogout() {
        localStorage.clear();
        sessionStorage.clear();
        navigate("/login");
    }

    return(
        <>
        <div className={className}>
       <div className={styles.container}>
        <Link to={"/feed"}>
        <div className={styles.option}>
        <span className={`material-symbols-outlined icon ${selectedOption === "home" ? "filled" : ""}`}>home</span>
        <label className={styles.option_name}>Home</label>
        </div>
        </Link>

        {/* <div className={styles.option}>
        <span className={`material-symbols-outlined icon ${selectedOption === "explore" ? "filled" : ""}`}>category</span>
        <label className={styles.option_name}>Explore</label>
        </div> */}

        <Link to={"/saved"}>
        <div className={styles.option}>
        <span className={`material-symbols-outlined icon ${selectedOption === "saved" ? "filled" : ""}`}>bookmarks</span>
        <label className={styles.option_name}>Saved</label>
        </div>
        </Link>

        <Link to={"/create-post"}>
        <div className={styles.option}>
        <span className={`material-symbols-outlined icon ${selectedOption === "post" ? "filled" : ""}`}>add_2</span>
        <label className={styles.option_name}>Post Project</label>
        </div>
        </Link>

        <Link to={"/profile/me"}>
        <div className={styles.option}>
        <span className={`material-symbols-outlined icon ${selectedOption === "you" ? "filled" : ""}`}>account_circle</span>
        <label className={styles.option_name}>You</label>
        </div>
        </Link>

        {isAdmin && (
        <Link to={"/admin"}>
        <div className={styles.option}>
        <span className={`material-symbols-outlined icon ${selectedOption === "admin" ? "filled" : ""}`}>admin_panel_settings</span>
        <label className={styles.option_name}>Admin</label>
        </div>
        </Link>
        )}

        <div className={styles.option} onClick={handleLogout}>
        <span className="material-symbols-outlined icon">logout</span>
        <label className={styles.option_name}>Logout</label>
        </div>

       </div>
       </div>
        </>
    )
}