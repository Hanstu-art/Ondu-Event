import { useRef, useState } from "react";

import {
  Link,
  useLocation,
  useNavigate
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";

import "./Login.css";

function Login() {

  const {
    login,
    googleLogin,
    resetPassword
  } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const accountType =
    location.pathname === "/college/login"
      ? "college"
      : location.pathname === "/developer/login"
        ? "developer"
        : "user";

  const emailInput = useRef(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [emailLoading, setEmailLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);

  // ========================================
  // ERROR HANDLING
  // ========================================

  const getErrorMessage = (err) => {

    console.error("Login error:", err);

    switch (err.code) {

      case "auth/invalid-credential":
        return "Incorrect email or password.";

      case "auth/invalid-email":
        return "Enter a valid email address.";

      case "auth/too-many-requests":
        return "Too many attempts. Please try again later.";

      case "auth/account-type-mismatch":

        if (accountType === "developer") {
          return "This account is not authorized for developer tools.";
        }

        return accountType === "college"
          ? "This is a user account. Choose User sign in instead."
          : "This is a college account. Choose College sign in instead.";

      case "auth/account-disabled":
        return "This account has been suspended. Contact the platform team.";

      case "auth/profile-not-found":
        return "Your account profile could not be found.";

      case "auth/college-pending":
        return "Your college registration is still awaiting administrator approval.";

      case "auth/college-rejected":
        return "Your college registration was rejected. Contact the platform administrator.";

      case "auth/unauthorized":
        return "You are not authorized to access this account.";

      case "auth/popup-closed-by-user":
        return "Google sign-in was cancelled.";

      case "auth/popup-blocked":
        return "Please allow popups for this website.";

      case "PERMISSION_DENIED":
      case "permission-denied":
        return "Database permission denied. Check your Firebase Database Rules.";

      default:

        if (err.message?.toLowerCase().includes("offline")) {
          return "Cannot connect to Firebase. Check your internet connection.";
        }

        return err.message || "Something went wrong. Please try again.";

    }

  };

  // ========================================
  // EMAIL LOGIN
  // ========================================

  const handleLogin = async (event) => {

    event.preventDefault();

    setError("");
    setNotice("");

    setEmailLoading(true);

    try {

      const expectedRole =
        accountType === "college"
          ? "college"
          : accountType === "developer"
            ? "developer"
            : "student";

      await login(
        email.trim(),
        password,
        expectedRole
      );

      if (accountType === "college") {

        navigate("/admin", { replace: true });

      } else if (accountType === "developer") {

        navigate("/developer/admin", { replace: true });

      } else {

        navigate("/", { replace: true });

      }

    } catch (err) {

      setError(getErrorMessage(err));

    } finally {

      setEmailLoading(false);

    }

  };

  // ========================================
  // GOOGLE LOGIN
  // ========================================

  const handleGoogleLogin = async () => {

    setError("");
    setNotice("");

    setGoogleLoading(true);

    try {

      await googleLogin("student");

      navigate("/", { replace: true });

    } catch (err) {

      setError(getErrorMessage(err));

    } finally {

      setGoogleLoading(false);

    }

  };

  // ========================================
  // FORGOT PASSWORD
  // ========================================

  const handlePasswordReset = async () => {

    setError("");
    setNotice("");

    if (!emailInput.current?.reportValidity()) {
      return;
    }

    setResettingPassword(true);

    try {

      await resetPassword(email.trim());

      setNotice(
        "Password reset link sent. Please check your email."
      );

    } catch (err) {

      setError(getErrorMessage(err));

    } finally {

      setResettingPassword(false);

    }

  };

  const isLoading =
    emailLoading ||
    googleLoading;

  // ========================================
  // LOGIN UI
  // ========================================

  return (

    <main className="login-page">

      <section className="login-card">

        <Link className="login-brand" to="/">
          NammaEvents
        </Link>

        <h1>

          {accountType === "college"
            ? "College sign in"
            : accountType === "developer"
              ? "Developer sign in"
              : "Sign in"}

        </h1>

        <p className="login-subtitle">

          {accountType === "college"
            ? "Sign in to manage your college events."
            : accountType === "developer"
              ? "Authorized platform developers only."
              : "Welcome back. Enter your details below."}

        </p>

        {/* ACCOUNT TYPE */}

        {accountType !== "developer" && (

          <fieldset className="login-account-type">

            <legend>Continue as</legend>

            <div className="login-account-options">

              <button

                aria-pressed={accountType === "college"}

                className={`login-account-option ${
                  accountType === "college"
                    ? "is-selected"
                    : ""
                }`}

                onClick={() => navigate("/college/login")}

                type="button"

              >

                <svg aria-hidden="true" viewBox="0 0 24 24">

                  <path d="M3 21h18M5 21V7l7-4 7 4v14M9 9h1m4 0h1m-6 4h1m4 0h1m-5 8v-4h4v4" />

                </svg>

                <span>College</span>

              </button>

              <button

                aria-pressed={accountType === "user"}

                className={`login-account-option ${
                  accountType === "user"
                    ? "is-selected"
                    : ""
                }`}

                onClick={() => navigate("/login")}

                type="button"

              >

                <svg aria-hidden="true" viewBox="0 0 24 24">

                  <circle cx="12" cy="8" r="4" />

                  <path d="M4 21v-2a8 8 0 0 1 16 0v2" />

                </svg>

                <span>User</span>

              </button>

            </div>

          </fieldset>

        )}

        {/* GOOGLE LOGIN */}

        {accountType === "user" && (

          <>

            <button

              type="button"

              className="google-login-button"

              onClick={handleGoogleLogin}

              disabled={isLoading}

            >

              <img

                src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"

                alt=""

              />

              {googleLoading
                ? "Connecting..."
                : "Continue with Google"}

            </button>

            <div className="login-divider">
              <span>OR</span>
            </div>

          </>

        )}

        {/* EMAIL LOGIN */}

        <form
          className="login-form"
          onSubmit={handleLogin}
        >

          <div className="login-field">

            <label htmlFor="login-email">
              Email Address
            </label>

            <input

              ref={emailInput}

              className="login-input"

              id="login-email"

              type="email"

              autoComplete="email"

              placeholder="you@example.com"

              value={email}

              onChange={(event) =>
                setEmail(event.target.value)
              }

              required

            />

          </div>

          <div className="login-field">

            <div className="login-field-heading">

              <label htmlFor="login-password">
                Password
              </label>

              <button

                className="login-text-button"

                type="button"

                onClick={handlePasswordReset}

                disabled={resettingPassword}

              >

                {resettingPassword
                  ? "Sending..."
                  : "Forgot password?"}

              </button>

            </div>

            <div className="login-password">

              <input

                className="login-input"

                id="login-password"

                type={showPassword ? "text" : "password"}

                autoComplete="current-password"

                placeholder="Enter your password"

                value={password}

                onChange={(event) =>
                  setPassword(event.target.value)
                }

                required

              />

              <button

                className="login-text-button"

                type="button"

                onClick={() =>
                  setShowPassword(!showPassword)
                }

              >

                {showPassword ? "Hide" : "Show"}

              </button>

            </div>

          </div>

          {/* ERROR */}

          {error && (

            <p
              className="login-message login-message--error"
              role="alert"
            >

              {error}

            </p>

          )}

          {/* SUCCESS */}

          {notice && (

            <p
              className="login-message login-message--success"
              role="status"
            >

              {notice}

            </p>

          )}

          {/* SUBMIT */}

          <button

            className="login-submit"

            type="submit"

            disabled={isLoading}

          >

            {emailLoading
              ? "Signing in..."
              : `Sign in as ${
                  accountType === "college"
                    ? "College"
                    : accountType === "developer"
                      ? "Developer"
                      : "User"
                }`}

          </button>

        </form>

        {/* REGISTER */}

        {accountType === "developer" ? (

          <p className="login-signup">
            Developer accounts are provisioned by the platform team.
          </p>

        ) : (

          <p className="login-signup">

            {accountType === "college"
              ? "Is your college new to NammaEvents?"
              : "Don't have an account?"}

            <Link
              to={
                accountType === "college"
                  ? "/college/register"
                  : "/register"
              }
            >

              {accountType === "college"
                ? " Register your college"
                : " Create one"}

            </Link>

          </p>

        )}

        <Link className="login-back-link" to="/">
          Back to Home
        </Link>

      </section>

    </main>

  );

}

export default Login;