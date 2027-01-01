import { useState } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

import "./Register.css";
import "./CollegeRegister.css";

function CollegeRegister() {
  const { registerCollege, logout } = useAuth();

  const [collegeName, setCollegeName] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleRegister(event) {
    event.preventDefault();

    setError("");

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
      await registerCollege(
        collegeName.trim(),
        contactName.trim(),
        email.trim(),
        password
      );

      // Registration is complete, but approval is pending.
      // Sign out so the pending account cannot enter the dashboard.
      await logout();

      setSuccess(true);

    } catch (registrationError) {
      console.error(
        "College registration error:",
        registrationError
      );

      switch (registrationError.code) {
        case "auth/email-already-in-use":
          setError("This email is already registered.");
          break;

        case "auth/invalid-email":
          setError("Please enter a valid email address.");
          break;

        case "auth/weak-password":
          setError("Please choose a stronger password.");
          break;

        case "PERMISSION_DENIED":
        case "permission-denied":
          setError(
            "Database permission denied. Please contact the administrator."
          );
          break;

        default:
          setError(
            registrationError.message ||
            "College registration failed. Please try again."
          );
      }

    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <main className="register-page">
        <section className="register-card college-register-card">

          <Link to="/" className="register-brand">
            NammaEvents
          </Link>

          <p className="college-register-eyebrow">
            COLLEGE PARTNERS
          </p>

          <h1>Registration submitted!</h1>

          <p className="register-subtitle">
            Your college account has been created successfully.
          </p>

          <div
            style={{
              background: "#fff7e6",
              border: "1px solid #f2d49b",
              borderRadius: "12px",
              padding: "18px",
              margin: "24px 0",
              textAlign: "left"
            }}
          >
            <h3 style={{ marginTop: 0 }}>
              Awaiting approval
            </h3>

            <p>
              Your registration is currently pending review
              by the NammaEvents administrator.
            </p>

            <p>
              Once your college is approved, you can sign in
              and access your college dashboard.
            </p>
          </div>

          <Link
            to="/college/login"
            className="register-submit"
            style={{
              display: "block",
              textAlign: "center",
              textDecoration: "none"
            }}
          >
            Go to college login
          </Link>

          <Link to="/" className="register-back">
            Back to home
          </Link>

        </section>
      </main>
    );
  }

  return (
    <main className="register-page">

      <section className="register-card college-register-card">

        <Link to="/" className="register-brand">
          NammaEvents
        </Link>

        <p className="college-register-eyebrow">
          COLLEGE PARTNERS
        </p>

        <h1>Register your college</h1>

        <p className="register-subtitle">
          Create a college account to start managing campus events.
        </p>

        <form
          onSubmit={handleRegister}
          className="register-form"
        >

          <div className="register-field">
            <label htmlFor="college-name">
              College name
            </label>

            <input
              id="college-name"
              type="text"
              placeholder="Enter your college name"
              value={collegeName}
              onChange={(event) =>
                setCollegeName(event.target.value)
              }
              autoComplete="organization"
              maxLength={120}
              required
            />
          </div>

          <div className="register-field">
            <label htmlFor="college-contact">
              Contact person
            </label>

            <input
              id="college-contact"
              type="text"
              placeholder="Enter your full name"
              value={contactName}
              onChange={(event) =>
                setContactName(event.target.value)
              }
              autoComplete="name"
              maxLength={80}
              required
            />
          </div>

          <div className="register-field">
            <label htmlFor="college-email">
              College email
            </label>

            <input
              id="college-email"
              type="email"
              placeholder="you@college.edu"
              value={email}
              onChange={(event) =>
                setEmail(event.target.value)
              }
              autoComplete="email"
              required
            />
          </div>

          <div className="register-field">
            <label htmlFor="college-password">
              Password
            </label>

            <input
              id="college-password"
              type="password"
              placeholder="Create a password"
              value={password}
              onChange={(event) =>
                setPassword(event.target.value)
              }
              autoComplete="new-password"
              minLength={6}
              required
            />
          </div>

          <div className="register-field">
            <label htmlFor="college-confirm-password">
              Confirm password
            </label>

            <input
              id="college-confirm-password"
              type="password"
              placeholder="Enter your password again"
              value={confirmPassword}
              onChange={(event) =>
                setConfirmPassword(event.target.value)
              }
              autoComplete="new-password"
              minLength={6}
              required
            />
          </div>

          {error && (
            <p
              className="register-error"
              role="alert"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            className="register-submit"
            disabled={loading}
          >
            {loading
              ? "Creating college account..."
              : "Create college account"}
          </button>

        </form>

        <p className="register-login">
          Already registered?

          <Link to="/college/login">
            {" "}Sign in as a college
          </Link>
        </p>

        <Link to="/login" className="register-back">
          Sign in as a user
        </Link>

      </section>

    </main>
  );
}

export default CollegeRegister;