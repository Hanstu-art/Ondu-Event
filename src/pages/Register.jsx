import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  RecaptchaVerifier,
  linkWithPhoneNumber
} from "firebase/auth";
import { doc, updateDoc } from "firebase/firestore";

import { auth, db } from "../services/firebase";
import { useAuth } from "../context/AuthContext";
import "./Register.css";

function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const recaptchaRef = useRef(null);
  const confirmationRef = useRef(null);
  const userRef = useRef(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otp, setOtp] = useState("");

  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const sendOTP = async () => {
    setError("");
    setNotice("");

    const formattedPhone = `+91${phone.replace(/\D/g, "")}`;

    if (!/^\+91[6-9]\d{9}$/.test(formattedPhone)) {
      setError("Enter a valid Indian mobile number.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (password.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    setLoading(true);

    try {
      // Create account first
      const result = await register(
        name.trim(),
        email.trim(),
        password
      );

      userRef.current = result.user;

      // Create invisible reCAPTCHA
      if (!recaptchaRef.current) {
        recaptchaRef.current = new RecaptchaVerifier(
          auth,
          "recaptcha-container",
          { size: "invisible" }
        );
      }

      await recaptchaRef.current.render();

      // Send OTP to link phone with email account
      confirmationRef.current = await linkWithPhoneNumber(
        result.user,
        formattedPhone,
        recaptchaRef.current
      );

      setOtpSent(true);
      setNotice("OTP sent successfully to your phone.");

    } catch (err) {
      console.error(err);

      if (err.code === "auth/invalid-phone-number") {
        setError("Invalid phone number.");
      } else if (err.code === "auth/credential-already-in-use") {
        setError("This phone number is already linked to another account.");
      } else if (err.code === "auth/too-many-requests") {
        setError("Too many attempts. Please try again later.");
      } else {
        setError(err.message || "Unable to send OTP.");
      }
    } finally {
      setLoading(false);
    }
  };

  const verifyOTP = async (event) => {
    event.preventDefault();

    setError("");
    setNotice("");
    setLoading(true);

    try {
      if (!/^\d{6}$/.test(otp)) {
        throw new Error("Enter the 6-digit OTP.");
      }

      await confirmationRef.current.confirm(otp);

      await updateDoc(
        doc(db, "users", userRef.current.uid),
        {
          phoneNumber: `+91${phone.replace(/\D/g, "")}`,
          phoneVerified: true
        }
      );

      navigate("/", { replace: true });

    } catch (err) {
      console.error(err);

      if (err.code === "auth/invalid-verification-code") {
        setError("Incorrect OTP. Please try again.");
      } else if (err.code === "auth/code-expired") {
        setError("OTP expired. Please request another OTP.");
      } else {
        setError(err.message || "Verification failed.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="register-page">
      <section className="register-card">

        <Link to="/" className="register-brand">
          NammaEvents
        </Link>

        <h1>Create Account</h1>

        <p className="register-subtitle">
          Join your campus community.
        </p>

        {!otpSent ? (

          <form
            className="register-form"
            onSubmit={(e) => {
              e.preventDefault();
              sendOTP();
            }}
          >

            <div className="register-field">
              <label>Full Name</label>
              <input
                type="text"
                placeholder="Enter your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="register-field">
              <label>Email Address</label>
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="register-field">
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

            <div className="register-field">
              <label>Password</label>
              <input
                type="password"
                placeholder="Create password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={6}
                required
              />
            </div>

            <div className="register-field">
              <label>Confirm Password</label>
              <input
                type="password"
                placeholder="Confirm password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            {error && <p className="register-error">{error}</p>}

            <button
              type="submit"
              className="register-submit"
              disabled={loading}
            >
              {loading ? "Sending OTP..." : "Send Verification OTP"}
            </button>

          </form>

        ) : (

          <form className="register-form" onSubmit={verifyOTP}>

            <p>
              Enter the 6-digit verification code sent to
              <strong> +91 {phone}</strong>.
            </p>

            <div className="register-field">
              <label>Verification Code</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="Enter OTP"
                value={otp}
                onChange={(e) =>
                  setOtp(e.target.value.replace(/\D/g, ""))
                }
                required
              />
            </div>

            {error && <p className="register-error">{error}</p>}
            {notice && <p>{notice}</p>}

            <button
              type="submit"
              className="register-submit"
              disabled={loading}
            >
              {loading ? "Verifying..." : "Verify & Complete Registration"}
            </button>

          </form>

        )}

        <div id="recaptcha-container"></div>

        <p className="register-login">
          Already have an account?
          <Link to="/login"> Sign in</Link>
        </p>

      </section>
    </main>
  );
}

export default Register;