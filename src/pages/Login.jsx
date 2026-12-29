import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  RecaptchaVerifier,
  signInWithPhoneNumber
} from "firebase/auth";

import { auth } from "../services/firebase";
import { useAuth } from "../context/AuthContext";
import "./Login.css";

function Login() {
  const { login, resetPassword } = useAuth();
  const navigate = useNavigate();

  const recaptchaRef = useRef(null);
  const confirmationRef = useRef(null);

  const [method, setMethod] = useState("email");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");

  const [otpSent, setOtpSent] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  const handleEmailLogin = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      await login(email.trim(), password);
      navigate("/");
    } catch (err) {
      setError("Invalid email or password.");
    } finally {
      setLoading(false);
    }
  };

  const sendOTP = async () => {
    setError("");
    setNotice("");

    const formattedPhone = `+91${phone.replace(/\D/g, "")}`;

    if (!/^\+91[6-9]\d{9}$/.test(formattedPhone)) {
      setError("Enter a valid Indian mobile number.");
      return;
    }

    setLoading(true);

    try {
      if (!recaptchaRef.current) {
        recaptchaRef.current = new RecaptchaVerifier(
          auth,
          "login-recaptcha",
          { size: "invisible" }
        );
      }

      await recaptchaRef.current.render();

      confirmationRef.current = await signInWithPhoneNumber(
        auth,
        formattedPhone,
        recaptchaRef.current
      );

      setOtpSent(true);
      setNotice("OTP sent successfully.");

    } catch (err) {
      console.error(err);
      setError(err.message || "Unable to send OTP.");
    } finally {
      setLoading(false);
    }
  };

  const verifyOTP = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      await confirmationRef.current.confirm(otp);
      navigate("/");
    } catch (err) {
      setError("Invalid or expired OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    setError("");
    setNotice("");

    if (!email) {
      setError("Enter your email address first.");
      return;
    }

    try {
      await resetPassword(email.trim());
      setNotice("Password reset email sent.");
    } catch (err) {
      setError("Unable to send password reset email.");
    }
  };

  return (
    <main className="login-page">
      <section className="login-card">

        <Link className="login-brand" to="/">
          NammaEvents
        </Link>

        <h1>Sign in</h1>

        <p className="login-subtitle">
          Welcome back to NammaEvents.
        </p>

        <div className="login-methods">
          <button
            type="button"
            onClick={() => {
              setMethod("email");
              setError("");
            }}
          >
            Email Login
          </button>

          <button
            type="button"
            onClick={() => {
              setMethod("phone");
              setError("");
            }}
          >
            Phone OTP
          </button>
        </div>

        {method === "email" ? (

          <form className="login-form" onSubmit={handleEmailLogin}>

            <div className="login-field">
              <label>Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </div>

            <div className="login-field">
              <label>Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                required
              />
            </div>

            <button
              type="button"
              onClick={handlePasswordReset}
              className="login-text-button"
            >
              Forgot password?
            </button>

            <button
              type="submit"
              className="login-submit"
              disabled={loading}
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>

          </form>

        ) : (

          <form
            className="login-form"
            onSubmit={(e) => {
              e.preventDefault();

              if (otpSent) {
                verifyOTP(e);
              } else {
                sendOTP();
              }
            }}
          >

            {!otpSent ? (

              <div className="login-field">
                <label>Phone Number</label>
                <input
                  type="tel"
                  placeholder="10-digit mobile number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  maxLength={10}
                  required
                />
                <small>Country code: +91</small>
              </div>

            ) : (

              <div className="login-field">
                <label>Enter OTP</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="6-digit OTP"
                  value={otp}
                  onChange={(e) =>
                    setOtp(e.target.value.replace(/\D/g, ""))
                  }
                  required
                />
              </div>

            )}

            <button
              type="submit"
              className="login-submit"
              disabled={loading}
            >
              {loading
                ? "Please wait..."
                : otpSent
                  ? "Verify & Login"
                  : "Send OTP"}
            </button>

          </form>

        )}

        {error && (
          <p className="login-message login-message--error">
            {error}
          </p>
        )}

        {notice && (
          <p className="login-message login-message--success">
            {notice}
          </p>
        )}

        <div id="login-recaptcha"></div>

        <p className="login-signup">
          Don't have an account?
          <Link to="/register"> Create one</Link>
        </p>

        <Link className="login-back-link" to="/">
          Back to home
        </Link>

      </section>
    </main>
  );
}

export default Login;