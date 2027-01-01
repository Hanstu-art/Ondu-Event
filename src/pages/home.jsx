
import { Link } from "react-router-dom";
import "./home.css";
import logo from "/workspaces/Ondu-Event/src/assets/N E LOGO.png";

function Home() {
  return (
    <main className="home-page">
      <header className="site-header">
        <Link className="site-brand" to="/" aria-label="NammaEvents home">
          <span className="site-brand-mark">
            <img src={logo} alt="" />
          </span>
          <span>Namma<span>Events</span></span>
        </Link>
        <nav className="site-nav" aria-label="Main navigation">
          <Link to="/events">Explore events</Link>
          <a href="#about">Our community</a>
          <a href="#colleges">For colleges</a>
          <Link className="site-nav-login" to="/login">Sign in</Link>
        </nav>
      </header>

      <section className="home-hero">
        <div className="home-hero-copy">
          <p className="home-eyebrow"><span /> CAMPUS LIFE, CONNECTED</p>
          <h1>Make your next campus moment <em>count.</em></h1>
          <p className="home-hero-description">
            Find the talks, festivals, workshops, and people that make campus
            life yours. It all starts with showing up.
          </p>
          <div className="home-hero-actions">
            <a className="home-button home-button-primary" href="#get-started">
              Find your place <span aria-hidden="true">→</span>
            </a>
            <a className="home-text-link" href="#about">
              Get to know NammaEvents <span aria-hidden="true">↓</span>
            </a>
          </div>
          <div className="home-hero-note">
            <span className="home-note-avatars" aria-hidden="true">
              <i>U</i><i>C</i><i>+</i>
            </span>
            <span>One campus community. Countless ways to connect.</span>
          </div>
        </div>

        <div className="home-hero-art" aria-hidden="true">
          <div className="hero-art-orbit orbit-one" />
          <div className="hero-art-orbit orbit-two" />
          <div className="hero-art-sun" />
          <div className="hero-art-campus">
            <div className="campus-roof" />
            <div className="campus-building">
              <div className="campus-columns"><i /><i /><i /><i /></div>
              <div className="campus-steps" />
            </div>
            <div className="campus-ground" />
          </div>
          <div className="hero-art-label hero-label-top">
            <span className="hero-label-icon">✦</span>
            <span><strong>Find your people</strong><small>Start with a shared interest</small></span>
          </div>
          <div className="hero-art-label hero-label-bottom">
            <span className="hero-label-dot" />
            <span><strong>Something is happening</strong><small>Be part of campus life</small></span>
            <span className="hero-label-arrow" aria-hidden="true">↗</span>
          </div>
          <span className="hero-art-caption">A community begins when we come together.</span>
        </div>
      </section>

      <section className="home-community" id="about">
        <div className="home-section-heading">
          <p className="home-eyebrow">MORE THAN A CALENDAR</p>
          <h2>Every campus has a story.<br /><em>Be part of yours.</em></h2>
        </div>
        <p className="home-community-copy">
          NammaEvents brings students and colleges together around the moments
          that make campus memorable—from a first workshop to a festival with
          your whole community.
        </p>
      </section>

      <section className="home-pillars" aria-label="How NammaEvents brings campuses together">
        <article className="home-pillar">
          <span className="home-pillar-number">01</span>
          <h3>Discover</h3>
          <p>Explore opportunities and experiences happening across your campus.</p>
          <span className="home-pillar-rule" />
        </article>
        <article className="home-pillar">
          <span className="home-pillar-number">02</span>
          <h3>Show up</h3>
          <p>Meet new people, learn something new, and make the day yours.</p>
          <span className="home-pillar-rule" />
        </article>
        <article className="home-pillar">
          <span className="home-pillar-number">03</span>
          <h3>Bring people together</h3>
          <p>Give your college a simple place to share what is happening.</p>
          <span className="home-pillar-rule" />
        </article>
      </section>

      <section className="home-portal-section" id="get-started">
        <div className="home-section-heading">
          <p className="home-eyebrow">YOUR CAMPUS, YOUR WAY</p>
          <h2>Where would you like to <em>begin?</em></h2>
          <p>Choose the path that fits you. You can always come back here.</p>
        </div>

        <div className="home-account-options">
          <article className="home-account-card home-user-card">
            <div className="home-account-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
              </svg>
            </div>
            <p className="home-account-kicker">FOR STUDENTS &amp; ATTENDEES</p>
            <h3>Find what brings you together.</h3>
            <p className="home-account-description">
              Discover campus events, meet your community, and make more of
              your college experience.
            </p>
            <div className="home-account-actions">
              <Link to="/login" className="home-account-login">
                User login <span aria-hidden="true">→</span>
              </Link>
              <Link to="/register" className="home-account-register">
                Create a user account
              </Link>
            </div>
          </article>

          <article className="home-account-card home-college-card" id="colleges">
            <div className="home-account-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M3 21h18M5 21V7l7-4 7 4v14M9 9h1m4 0h1m-6 4h1m4 0h1m-5 8v-4h4v4" />
              </svg>
            </div>
            <p className="home-account-kicker">FOR COLLEGES &amp; ORGANIZERS</p>
            <h3>Give your events a bigger stage.</h3>
            <p className="home-account-description">
              Create a college account and bring your campus events and
              community into one place.
            </p>
            <div className="home-account-actions">
              <Link to="/college/login" className="home-account-login">
                College login <span aria-hidden="true">→</span>
              </Link>
              <Link to="/college/register" className="home-account-register">
                Register your college
              </Link>
            </div>
          </article>
        </div>
      </section>

      <footer className="home-footer">
        <Link className="site-brand" to="/" aria-label="NammaEvents home">
          <span className="site-brand-mark"><img src={logo} alt="" /></span>
          <span>Namma<span>Events</span></span>
        </Link>
        <p>Your campus. Your community. Your events.</p>
        <span>© {new Date().getFullYear()} NammaEvents</span>
      </footer>
    </main>
  );
}

export default Home;