
import { Link } from "react-router-dom";
import "./home.css";
import logo from "/workspaces/Ondu-Event/src/assets/N E LOGO.png";
function Home() {
  return (
    <div className="home-page">

      <div className="welcome-card">

        <div className="brand-icon">
          <img src={logo} alt="NammaEvents Logo" />
        </div>

        <h1>
          Namma<span>Events</span>
        </h1>

        <p className="welcome-tagline">
          Your Campus. Your Community. Your Events.
        </p>

        <div className="welcome-divider"></div>

        <h2>Welcome!</h2>

        <p className="welcome-description">
          Discover events, connect with colleges and
          explore opportunities across campuses.
        </p>

        <div className="auth-buttons">

          <Link to="/login" className="welcome-login">
            Login
          </Link>

          <Link to="/register" className="welcome-register">
            Create an Account
          </Link>

        </div>

        <p className="welcome-footer">
          Connecting Campus Communities
        </p>

      </div>

    </div>
  );
}

export default Home;