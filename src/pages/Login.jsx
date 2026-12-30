import { useRef, useState } from "react";

import { Link, useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

import "./Login.css";

function Login() {
  const { login, googleLogin, resetPassword } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();
  const accountType = location.pathname === "/college/login"
    ? "college"
    : "user";

  const emailInput = useRef(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [loading, setLoading] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);

  // Email login
  const handleLogin = async (event) => {
    event.preventDefault();

    setError("");
    setNotice("");
    setLoading(true);

    try {
      await login(
        email.trim(),
        password,
        accountType === "college" ? "college" : "student"
      );

      navigate(accountType === "college" ? "/admin" : "/", { replace: true });

    } catch (err) {
      console.error(err);

      if (err.code === "auth/account-type-mismatch") {
        setError(
          accountType === "college"
            ? "This is a user account. Choose User sign in instead."
            : "This is a college account. Choose College sign in instead."
        );
      } else if (err.code === "auth/invalid-credential") {
        setError("Incorrect email or password.");
      } else if (err.code === "auth/invalid-email") {
        setError("Enter a valid email address.");
      } else if (err.code === "auth/too-many-requests") {
        setError("Too many attempts. Please try again later.");
      } else {
        setError("Unable to sign in. Please try again.");
      }

    } finally {
      setLoading(false);
    }
  };

  // Google login
  const handleGoogleLogin = async () => {
    setError("");
    setNotice("");
    setLoading(true);

    try {
      await googleLogin("student");

      navigate("/", { replace: true });

    } catch (err) {
      console.error("Google login error:", err);

      if (err.code === "auth/account-type-mismatch") {
        setError("This is a college account. Choose College sign in instead.");
      } else if (err.code === "auth/popup-closed-by-user") {
        setError("Google sign-in was cancelled.");
      } else if (err.code === "auth/popup-blocked") {
        setError("Please allow popups for this website.");
      } else {
        setError(err.message || "Google login failed.");
      }

    } finally {
      setLoading(false);
    }
  };

  // Forgot password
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
      console.error(err);

      if (err.code === "auth/invalid-email") {
        setError("Enter a valid email address.");
      } else {
        setError("Unable to send reset link. Please try again.");
      }

    } finally {
      setResettingPassword(false);
    }
  };

  return (
    <main className="login-page">

      <section className="login-card">

        <Link className="login-brand" to="/">
          NammaEvents
        </Link>

        <h1>{accountType === "college" ? "College sign in" : "Sign in"}</h1>

        <p className="login-subtitle">
          {accountType === "college"
            ? "Sign in to manage your college events."
            : "Welcome back. Enter your details below."}
        </p>

        <fieldset className="login-account-type">
          <legend>Continue as</legend>
          <div className="login-account-options">
            <button
              aria-pressed={accountType === "college"}
              className={`login-account-option${accountType === "college" ? " is-selected" : ""}`}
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
              className={`login-account-option${accountType === "user" ? " is-selected" : ""}`}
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

        {/* Google Login */}

        {accountType === "user" && (
          <>
            <button
              type="button"
              className="google-login-button"
              onClick={handleGoogleLogin}
              disabled={loading}
            >
              <img
                src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
                alt=""
              />
              {loading ? "Connecting..." : "Continue with Google"}
            </button>

            <div className="login-divider">
              <span>OR</span>
            </div>
          </>
        )}

        {/* Email Login */}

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
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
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
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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

          {error && (
            <p
              className="login-message login-message--error"
              role="alert"
            >
              {error}
            </p>
          )}

          {notice && (
            <p
              className="login-message login-message--success"
              role="status"
            >
              {notice}
            </p>
          )}

          <button
            className="login-submit"
            type="submit"
            disabled={loading}
          >
            {loading
              ? "Signing in..."
              : `Sign in as ${accountType === "college" ? "College" : "User"}`}
          </button>

        </form>

        <p className="login-signup">
          {accountType === "college"
            ? "Is your college new to NammaEvents?"
            : "Don't have an account?"}
          <Link to={accountType === "college" ? "/college/register" : "/register"}>
            {accountType === "college" ? " Register your college" : " Create one"}
          </Link>
        </p>

        <Link className="login-back-link" to="/">
          Back to Home
        </Link>

      </section>

    </main>
  );
}

export default Login;