import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Login.css";

function Login() {
  const { login, resetPassword } = useAuth();
  const navigate = useNavigate();
  const emailInput = useRef(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);

  const handleLogin = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);

    try {
      await login(email.trim(), password);
      navigate("/");
    } catch (err) {
      if (err.code === "auth/invalid-credential") {
        setError("That email and password combination doesn't look right.");
      } else if (err.code === "auth/invalid-email") {
        setError("Enter a valid email address and try again.");
      } else if (err.code === "auth/too-many-requests") {
        setError("Too many attempts. Please wait a moment before trying again.");
      } else {
        setError("We couldn't sign you in. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    setError("");
    setNotice("");

    if (!emailInput.current?.reportValidity()) {
      return;
    }

    setResettingPassword(true);
    try {
      await resetPassword(email.trim());
      setNotice("If an account exists for that email, a reset link is on its way.");
    } catch (err) {
      if (err.code === "auth/user-not-found") {
        setNotice("If an account exists for that email, a reset link is on its way.");
      } else if (err.code === "auth/invalid-email") {
        setError("Enter a valid email address to reset your password.");
      } else if (err.code === "auth/too-many-requests") {
        setError("Too many attempts. Please wait a moment before trying again.");
      } else {
        setError("We couldn't send a reset link. Please try again.");
      }
    } finally {
      setResettingPassword(false);
    }
  };

  return (
    <main className="login-page">
      <section className="login-card" aria-labelledby="login-title">
        <Link className="login-brand" to="/">Campus Gather</Link>
        <h1 id="login-title">Sign in</h1>
        <p className="login-subtitle">Welcome back. Enter your details below.</p>

        <form className="login-form" onSubmit={handleLogin}>
          <div className="login-field">
            <label htmlFor="login-email">Email address</label>
            <input
              ref={emailInput}
              className="login-input"
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>

          <div className="login-field">
            <div className="login-field-heading">
              <label htmlFor="login-password">Password</label>
              <button
                className="login-text-button"
                type="button"
                onClick={handlePasswordReset}
                disabled={resettingPassword}
              >
                {resettingPassword ? "Sending..." : "Forgot password?"}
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
                onChange={(event) => setPassword(event.target.value)}
                required
              />
              <button
                className="login-text-button"
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          {error && <p className="login-message login-message--error" role="alert">{error}</p>}
          {notice && <p className="login-message login-message--success" role="status">{notice}</p>}

          <button className="login-submit" type="submit" disabled={loading}>
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="login-signup">
          Don&apos;t have an account? <Link to="/register">Create one</Link>
        </p>
        <Link className="login-back-link" to="/">Back to home</Link>
      </section>
    </main>
  );
}

export default Login;
