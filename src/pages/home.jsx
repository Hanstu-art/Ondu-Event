
import { Link } from "react-router-dom";
import "./home.css";
import logo from "/workspaces/Ondu-Event/src/assets/N E LOGO.png";
function Home() {
  return (
    <main className="home-page">
      <section className="welcome-card">
        <header className="welcome-header">
          <div className="brand-icon">
            <img src={logo} alt="" />
          </div>
          <div>
            <h1>Namma<span>Events</span></h1>
            <p className="welcome-tagline">
              Your Campus. Your Community. Your Events.
            </p>
          </div>
        </header>

        <div className="welcome-intro">
          <p className="welcome-eyebrow">WELCOME TO NAMMAEVENTS</p>
          <h2>Campus life starts here.</h2>
          <p className="welcome-description">
            Discover events or bring your campus community together. Choose
            how you want to get started.
          </p>
        </div>

        <div className="home-account-options">
          <article className="home-account-card home-user-card">
            <div className="home-account-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
              </svg>
            </div>
            <p className="home-account-kicker">FOR ATTENDEES</p>
            <h3>I'm a User</h3>
            <p className="home-account-description">
              Find campus events, save your favorites, and join your community.
            </p>
            <div className="home-account-actions">
              <Link to="/login" className="home-account-login">
                User login
              </Link>
              <Link to="/register" className="home-account-register">
                Create a user account
              </Link>
            </div>
          </article>

          <article className="home-account-card home-college-card">
            <div className="home-account-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M3 21h18M5 21V7l7-4 7 4v14M9 9h1m4 0h1m-6 4h1m4 0h1m-5 8v-4h4v4" />
              </svg>
            </div>
            <p className="home-account-kicker">FOR CAMPUS ORGANIZERS</p>
            <h3>I'm a College</h3>
            <p className="home-account-description">
              Create your college account and manage events for your campus.
            </p>
            <div className="home-account-actions">
              <Link to="/college/login" className="home-account-login">
                College login
              </Link>
              <Link to="/college/register" className="home-account-register">
                Register your college
              </Link>
            </div>
          </article>
        </div>

        <p className="welcome-footer">Connecting campus communities</p>
      </section>
    </main>
  );
}

export default Home;