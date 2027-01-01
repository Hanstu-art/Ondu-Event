import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import logo from "../assets/N E LOGO.png";
import "./Events.css";

const events = [
  {
    id: 1,
    title: "Design for Tomorrow",
    category: "Workshop",
    date: "18",
    month: "JAN",
    weekday: "Monday",
    time: "10:00 AM",
    venue: "Innovation Hub",
    college: "National Institute of Design",
    registrations: 128,
    accent: "violet",
  },
  {
    id: 2,
    title: "Campus Founders Meetup",
    category: "Networking",
    date: "20",
    month: "JAN",
    weekday: "Wednesday",
    time: "4:30 PM",
    venue: "The Commons",
    college: "IIM Bangalore",
    registrations: 86,
    accent: "blue",
  },
  {
    id: 3,
    title: "Autumn Music Night",
    category: "Festival",
    date: "24",
    month: "JAN",
    weekday: "Sunday",
    time: "6:00 PM",
    venue: "Open Air Theatre",
    college: "Christ University",
    registrations: 312,
    accent: "orange",
  },
  {
    id: 4,
    title: "Introduction to Robotics",
    category: "Workshop",
    date: "27",
    month: "JAN",
    weekday: "Wednesday",
    time: "11:00 AM",
    venue: "Engineering Block",
    college: "RV College of Engineering",
    registrations: 54,
    accent: "green",
  },
  {
    id: 5,
    title: "Future of AI Conference",
    category: "Conference",
    date: "02",
    month: "FEB",
    weekday: "Tuesday",
    time: "9:30 AM",
    venue: "Main Auditorium",
    college: "BITS Pilani",
    registrations: 240,
    accent: "navy",
  },
  {
    id: 6,
    title: "The Open Mic Evening",
    category: "Culture",
    date: "06",
    month: "FEB",
    weekday: "Saturday",
    time: "7:00 PM",
    venue: "Student Plaza",
    college: "Mount Carmel College",
    registrations: 95,
    accent: "rose",
  },
];

const categories = ["All events", "Workshop", "Networking", "Festival", "Conference", "Culture"];

function Icon({ name, size = 18 }) {
  const paths = {
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    filter: <><path d="M4 6h16M7 12h10M10 18h4" /></>,
  };

  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  );
}

function Events() {
  const [category, setCategory] = useState("All events");
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");

  const filteredEvents = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return events.filter((event) => {
      const matchesCategory = category === "All events" || event.category === category;
      const searchable = `${event.title} ${event.category} ${event.venue} ${event.college}`.toLowerCase();
      return matchesCategory && (!normalized || searchable.includes(normalized));
    });
  }, [category, query]);

  function registerForEvent(eventName) {
    setNotice(`You’re on the interest list for ${eventName}.`);
    window.setTimeout(() => setNotice(""), 3000);
  }

  return (
    <main className="events-page">
      <header className="events-header">
        <Link className="events-brand" to="/" aria-label="NammaEvents home">
          <span className="events-brand-mark"><img src={logo} alt="" /></span>
          <span>Namma<span>Events</span></span>
        </Link>
        <nav className="events-nav" aria-label="Main navigation">
          <Link className="is-active" to="/events">Events</Link>
          <Link to="/#about">Our community</Link>
          <Link to="/college/login">College login</Link>
          <Link className="events-profile" to="/login" aria-label="Sign in">A</Link>
        </nav>
      </header>

      <section className="events-hero">
        <div className="events-hero-copy">
          <p className="events-eyebrow"><span /> CAMPUS EVENTS</p>
          <h1>Find your next<br /><em>good moment.</em></h1>
          <p>Workshops, festivals, talks and meetups happening across campuses near you.</p>
        </div>
        <div className="events-hero-art" aria-hidden="true">
          <span className="event-art-sun" />
          <span className="event-art-ring event-art-ring-one" />
          <span className="event-art-ring event-art-ring-two" />
          <div className="event-art-card event-art-card-one">
            <small>THIS WEEK</small>
            <strong>12 experiences</strong>
            <span>waiting to be discovered</span>
          </div>
          <div className="event-art-card event-art-card-two">
            <i>✦</i>
            <span><strong>Show up</strong><small>Meet your community</small></span>
          </div>
        </div>
      </section>

      {notice && <p className="events-notice" role="status">{notice}</p>}

      <section className="events-directory" aria-label="Event directory">
        <div className="events-toolbar">
          <label className="events-search">
            <Icon name="search" size={19} />
            <span className="sr-only">Search events</span>
            <input
              type="search"
              placeholder="Search events, colleges or venues"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <button className="events-filter-button" type="button" onClick={() => setCategory("All events")}>
            <Icon name="filter" size={17} /> Clear filters
          </button>
        </div>

        <div className="events-category-row" aria-label="Filter by category">
          {categories.map((item) => (
            <button
              type="button"
              key={item}
              className={category === item ? "is-selected" : ""}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="events-results-heading">
          <div>
            <p className="events-eyebrow">UPCOMING EXPERIENCES</p>
            <h2>{category === "All events" ? "Explore all events" : category}</h2>
          </div>
          <span>{filteredEvents.length} {filteredEvents.length === 1 ? "event" : "events"}</span>
        </div>

        {filteredEvents.length > 0 ? (
          <div className="events-grid">
            {filteredEvents.map((event) => (
              <article className="events-card" key={event.id}>
                <div className={`events-card-art accent-${event.accent}`}>
                  <span className="events-card-category">{event.category}</span>
                  <div className="events-card-date">
                    <strong>{event.date}</strong>
                    <span>{event.month}</span>
                  </div>
                  <span className="events-card-shape shape-one" />
                  <span className="events-card-shape shape-two" />
                </div>
                <div className="events-card-content">
                  <p className="events-card-college">{event.college}</p>
                  <h3>{event.title}</h3>
                  <div className="events-card-meta">
                    <span><Icon name="calendar" size={15} /> {event.weekday}</span>
                    <span><Icon name="clock" size={15} /> {event.time}</span>
                  </div>
                  <p className="events-card-venue"><Icon name="pin" size={15} /> {event.venue}</p>
                  <div className="events-card-footer">
                    <span><i>{event.registrations}</i> registered</span>
                    <button type="button" onClick={() => registerForEvent(event.title)}>
                      I&apos;m interested <Icon name="arrow" size={16} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="events-empty">
            <span><Icon name="search" size={24} /></span>
            <h3>No events found</h3>
            <p>Try a different search or category.</p>
            <button type="button" onClick={() => { setCategory("All events"); setQuery(""); }}>View all events</button>
          </div>
        )}
      </section>

      <footer className="events-footer">
        <Link className="events-brand" to="/">
          <span className="events-brand-mark"><img src={logo} alt="" /></span>
          <span>Namma<span>Events</span></span>
        </Link>
        <p>Your campus. Your community. Your events.</p>
        <span>© {new Date().getFullYear()} NammaEvents</span>
      </footer>
    </main>
  );
}

export default Events;
