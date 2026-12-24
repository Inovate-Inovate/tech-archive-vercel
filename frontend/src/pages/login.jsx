import Header from "../components/header/header";
// import Footer from "../components/footer/footer";
import styles from "./authForm.module.css";
import Button from "../components/buttons/button";
import welcomeGraphic from "../assets/graphics/welcome_aboard.svg";
import Alert from "../components/alertPopUP/alertPopUp";
import PasswordField from "../components/passwordField/passwordField";
import { useRef, useState } from "react";
import validator from "validator";
import BtnLoader from "../components/loaders/btnLoader";
import { signin } from "../utils/api";
import { getEmailDomainError } from "../utils/emailPolicy";
import { useNavigate, Link } from "react-router-dom";
import { cacheAuthRole } from "../utils/auth";

export default function LoginPage() {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const { email, password } = formData;
  const formNotEmpty = email.trim() && password.trim();
  const navigate = useNavigate();

  const alertRef = useRef(null);
  const [alert, setAlert] = useState(null);

  function showAlert(type, msg) {
    setAlert({ type, msg });
    clearTimeout(alertRef.current);
    alertRef.current = setTimeout(() => setAlert(null), 3000);
  }
  const closeAlert = () => setAlert(null);

  function validateForm() {
    if (!validator.isEmail(email)) {
      showAlert("error", "Invalid email!");
      return false;
    } else if (/\s/.test(password)) {
      showAlert("error", "Password cannot have spaces");
      return false;
    }
    const domainError = getEmailDomainError(email);
    if (domainError) {
      showAlert("error", domainError);
      return false;
    }
    return true;
  }

  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validateForm()) return;
    setSubmitting(true);
    try {
      const data = await signin(email, password);
      if (data.data?.token) {
        localStorage.setItem("auth_token", data.data.token);
        cacheAuthRole(data.data.user?.role);
        showAlert("success", "Logged in successfully");
        setTimeout(() => navigate("/feed"), 1000);
      }
    } catch (err) {
      const msg = err?.message || "Signin failed";
      showAlert("error", msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className={styles.app}>
        <Header />

        {alert && (
          <Alert type={alert.type} msg={alert.msg} handleCloseClick={closeAlert} />
        )}

        <div className={styles.bodyContainer}>
          <div className={styles.formParent}>
            <div className={styles.formContainer}>

              <div className={styles.formTitleDescription}>
              <h1 className={styles.title}>Welcome Back</h1>
              <label className="description">
                Good to see you again...
              </label>
              </div>
              <fieldset disabled={submitting} className={submitting ? "fieldsetDisabled" : ""}>
              <form>
                <div className={styles.inputGroup}>
                  <label>Email address</label>
                  <input
                    placeholder="pawanteja@email.com"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  ></input>
                </div>

                <div className={styles.inputGroup}>
                  <label>Password</label>
                  <PasswordField
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  />
                </div>


                <Button
                  variant="primaryBlack"
                  status={formNotEmpty && !submitting ? "active" : "disabled"}
                  onClick={handleSubmit}
                  className={styles.submitButton}
                >
                  {submitting ? <BtnLoader /> : "Login"}
                </Button>
                
              </form>
              </fieldset>
            </div>
            <div className={styles.otherLinks}>
            <p>
              Don't have an account? <Link to="/register" className="link">Register</Link>
            </p>
            <p>
              <Link to="/reset-password" className="link">Forgot password?</Link>
            </p>
            </div>
          </div>
          <div className={styles.graphicContainer}>
            <img src={welcomeGraphic} className={styles.graphic} />
          </div>
        </div>

        {/* <Footer className={styles.footer} /> */}
      </div>
    </>
  );
}
