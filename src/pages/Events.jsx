import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  onValue,
  ref,
  remove,
  serverTimestamp,
  set,
} from "firebase/database";

import { useAuth } from "../context/AuthContext";
import { realtimeDB } from "../services/firebase";
import logo from "../assets/N E LOGO.png";

import "./Events.css";

// Category colours
const accents = [
  "violet",
  "blue",
  "orange",
  "green",
  "navy",
  "rose"
];

// Format event date
function formatEventDate(dateString) {
  if (!dateString) {
    return {
      date: "--",
      month: "---",
      weekday: "Date unavailable"
    };
  }

  const date = new Date(`${dateString}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return {
      date: "--",
      month: "---",
      weekday: "Date unavailable"
    };
  }

  return {
    date: String(date.getDate()).padStart(2, "0"),
    month: date.toLocaleString("en-IN", {
      month: "short"
    }).toUpperCase(),
    weekday: date.toLocaleString("en-IN", {
      weekday: "long"
    })
  };
}

// Format time
function formatTime(time) {
  if (!time) {
    return "Time not announced";
  }

  const parts = String(time).split(":");

  if (parts.length < 2) {
    return time;
  }

  const hours = Number(parts[0]);
  const minutes = parts[1];

  if (Number.isNaN(hours)) {
    return time;
  }

  const period = hours >= 12 ? "PM" : "AM";
  const formattedHours = hours % 12 || 12;

  return `${formattedHours}:${minutes} ${period}`;
}

// Icons
function Icon({ name, size = 18 }) {
  const paths = {
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),

    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 10h18" />
      </>
    ),

    pin: (
      <>
        <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),

    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),

    arrow: (
      <>
        <path d="M5 12h14M13 6l6 6-6 6" />
      </>
    ),

    filter: (
      <>
        <path d="M4 6h16M7 12h10M10 18h4" />
      </>
    )
  };

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}

function Events() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [studentActions, setStudentActions] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [category, setCategory] = useState("All events");
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");

  // Fetch Firebase data
  useEffect(() => {
    let eventsData = {};
    let programmesData = {};

    let eventsLoaded = false;
    let programmesLoaded = false;
    let hasError = false;

    function updateEvents() {
      if (!eventsLoaded || !programmesLoaded || hasError) {
        return;
      }

      const firebaseEvents = eventsData || {};
      const firebaseProgrammes = programmesData || {};

      // Find programme times
      const programmeTimes = {};

      Object.values(firebaseProgrammes).forEach((programme) => {
        if (!programme) return;

        const eventId = programme.event_id;

        if (
          eventId &&
          programme.time &&
          !programmeTimes[eventId]
        ) {
          programmeTimes[eventId] = programme.time;
        }
      });

      // Convert Firebase data into event cards
      const formattedEvents = Object.entries(firebaseEvents)
        .filter(([, event]) => (
          event &&
          typeof event === "object" &&
          event.published !== false
        ))
        .map(([key, event], index) => {
          const dateInfo = formatEventDate(event.date);

          return {
            id: key,

            title: event.title || "Untitled event",

            category: event.category || "Other",

            description: event.description || "",

            date: dateInfo.date,

            month: dateInfo.month,

            weekday: dateInfo.weekday,

            time: formatTime(programmeTimes[key] || event.time),

            venue: event.venue || "Venue not announced",

            college: event.college || "College not specified",

            // Registration data is private.
            registrations: null,

            fee: Number(event.fee) || 0,

            seats: Number(event.seats) || 0,

            mode: event.mode || "Not specified",

            eligibility: event.eligibility || "Not specified",

            lastDate: event.last_date || "",
            poster: event.poster_file || "",
            canRegister: Boolean(event.ownerId) && event.published !== false,

            accent: accents[index % accents.length]
          };
        });

      // Sort events by date
      formattedEvents.sort((a, b) => {
        const dateA = eventsData[a.id]?.date
          ? new Date(`${eventsData[a.id].date}T00:00:00`).getTime()
          : Infinity;

        const dateB = eventsData[b.id]?.date
          ? new Date(`${eventsData[b.id].date}T00:00:00`).getTime()
          : Infinity;

        return dateA - dateB;
      });

      setEvents(formattedEvents);
      setLoading(false);
      setError("");
    }

    // Handle Firebase errors
    function handleFirebaseError(firebaseError) {
      if (hasError) return;

      hasError = true;

      console.error("Firebase error:", firebaseError);

      setError(
        `Unable to load events: ${firebaseError.message}`
      );

      setLoading(false);
    }

    // Fetch only public events
    const unsubscribeEvents = onValue(
      ref(realtimeDB, "events"),

      (snapshot) => {
        eventsData = snapshot.val() || {};
        eventsLoaded = true;

        updateEvents();
      },

      handleFirebaseError
    );

    // Fetch only public programmes
    const unsubscribeProgrammes = onValue(
      ref(realtimeDB, "programmes"),

      (snapshot) => {
        programmesData = snapshot.val() || {};
        programmesLoaded = true;

        updateEvents();
      },

      handleFirebaseError
    );

    // Clean up Firebase listeners
    return () => {
      unsubscribeEvents();
      unsubscribeProgrammes();
    };
  }, []);

  useEffect(() => {
    if (!user || profile?.role !== "student") {
      return undefined;
    }

    const unsubscribeActions = events.filter((event) => event.canRegister).flatMap((event) => [
      onValue(
        ref(realtimeDB, `eventRegistrations/${event.id}/${user.uid}`),
        (snapshot) => {
          setStudentActions((current) => ({
            ...current,
            [user.uid]: {
              ...current[user.uid],
              [event.id]: {
                ...current[user.uid]?.[event.id],
                registered: snapshot.exists(),
              },
            },
          }));
        },
        (firebaseError) => {
          console.error("Event registration status error:", firebaseError);
          setNotice(`Unable to load registration status: ${firebaseError.message}`);
        }
      ),
      onValue(
        ref(realtimeDB, `eventInterests/${event.id}/${user.uid}`),
        (snapshot) => {
          setStudentActions((current) => ({
            ...current,
            [user.uid]: {
              ...current[user.uid],
              [event.id]: {
                ...current[user.uid]?.[event.id],
                interested: snapshot.exists(),
              },
            },
          }));
        },
        (firebaseError) => {
          console.error("Event interest status error:", firebaseError);
          setNotice(`Unable to load interest status: ${firebaseError.message}`);
        }
      ),
    ]);

    return () => unsubscribeActions.forEach((unsubscribe) => unsubscribe());
  }, [events, profile?.role, user]);

  // Get categories from Firebase
  const categories = useMemo(() => {
    const uniqueCategories = [
      ...new Set(events.map((event) => event.category))
    ];

    return ["All events", ...uniqueCategories];
  }, [events]);

  // Search and filter
  const filteredEvents = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    return events.filter((event) => {
      const matchesCategory =
        category === "All events" ||
        event.category === category;

      const searchable = `
        ${event.title}
        ${event.category}
        ${event.venue}
        ${event.college}
        ${event.description}
      `.toLowerCase();

      return (
        matchesCategory &&
        (!normalized || searchable.includes(normalized))
      );
    });
  }, [events, category, query]);

  function requireStudent() {
    if (!user) {
      setNotice("Sign in with a student account to continue.");
      navigate("/login");
      return false;
    }

    if (profile?.role !== "student") {
      setNotice("Only student accounts can register or show interest.");
      return false;
    }

    return true;
  }

  function getStudentDetails() {
    return {
      name: profile.name || user.displayName || "Student",
      email: user.email || "",
      createdAt: serverTimestamp(),
    };
  }

  async function registerForEvent(event) {
    if (!requireStudent()) return;
    if (!event.canRegister) {
      setNotice("This event is not yet accepting online registrations.");
      return;
    }
    if (studentActions[user.uid]?.[event.id]?.registered) {
      setNotice(`You're already registered for ${event.title}.`);
      return;
    }

    try {
      await set(
        ref(realtimeDB, `eventRegistrations/${event.id}/${user.uid}`),
        getStudentDetails()
      );
      setNotice(`You're registered for ${event.title}.`);
    } catch (firebaseError) {
      console.error("Event registration error:", firebaseError);
      setNotice(`Unable to register: ${firebaseError.message}`);
    }
  }

  async function toggleInterest(event) {
    if (!requireStudent()) return;
    if (!event.canRegister) {
      setNotice("This event is not yet accepting online interest.");
      return;
    }

    const interestRef = ref(
      realtimeDB,
      `eventInterests/${event.id}/${user.uid}`
    );

    try {
      if (studentActions[user.uid]?.[event.id]?.interested) {
        await remove(interestRef);
        setNotice(`Removed your interest in ${event.title}.`);
      } else {
        await set(interestRef, getStudentDetails());
        setNotice(`You're on the interest list for ${event.title}.`);
      }
    } catch (firebaseError) {
      console.error("Event interest update error:", firebaseError);
      setNotice(`Unable to update your interest: ${firebaseError.message}`);
    }
  }

  return (
    <main className="events-page">

      {/* HEADER */}
      <header className="events-header">

        <Link
          className="events-brand"
          to="/"
          aria-label="NammaEvents home"
        >
          <span className="events-brand-mark">
            <img src={logo} alt="" />
          </span>

          <span>
            Namma<span>Events</span>
          </span>
        </Link>

        <nav className="events-nav">

          <Link className="is-active" to="/events">
            Events
          </Link>

          <Link to="/#about">
            Our community
          </Link>

          <Link to="/college/login">
            College login
          </Link>

          <Link
            className="events-profile"
            to="/login"
            aria-label="Sign in"
          >
            A
          </Link>

        </nav>

      </header>

      {/* HERO SECTION */}
      <section className="events-hero">

        <div className="events-hero-copy">

          <p className="events-eyebrow">
            <span />
            CAMPUS EVENTS
          </p>

          <h1>
            Find your next
            <br />
            <em>good moment.</em>
          </h1>

          <p>
            Workshops, festivals, talks and meetups
            happening across campuses near you.
          </p>

        </div>

        <div
          className="events-hero-art"
          aria-hidden="true"
        >

          <span className="event-art-sun" />

          <span className="event-art-ring event-art-ring-one" />

          <span className="event-art-ring event-art-ring-two" />

          <div className="event-art-card event-art-card-one">

            <small>LIVE EVENTS</small>

            <strong>
              {events.length} experiences
            </strong>

            <span>
              waiting to be discovered
            </span>

          </div>

          <div className="event-art-card event-art-card-two">

            <i>✦</i>

            <span>
              <strong>Show up</strong>

              <small>Meet your community</small>
            </span>

          </div>

        </div>

      </section>

      {/* NOTIFICATION */}
      {notice && (
        <p className="events-notice" role="status">
          {notice}
        </p>
      )}

      {/* EVENTS DIRECTORY */}
      <section
        className="events-directory"
        aria-label="Event directory"
      >

        {/* SEARCH */}
        <div className="events-toolbar">

          <label className="events-search">

            <Icon name="search" size={19} />

            <span className="sr-only">
              Search events
            </span>

            <input
              type="search"
              placeholder="Search events, colleges or venues"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />

          </label>

          <button
            className="events-filter-button"
            type="button"
            onClick={() => {
              setCategory("All events");
              setQuery("");
            }}
          >

            <Icon name="filter" size={17} />

            Clear filters

          </button>

        </div>

        {/* CATEGORY FILTERS */}
        <div
          className="events-category-row"
          aria-label="Filter by category"
        >

          {categories.map((item) => (
            <button
              type="button"
              key={item}
              className={
                category === item
                  ? "is-selected"
                  : ""
              }
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}

        </div>

        {/* RESULTS HEADING */}
        <div className="events-results-heading">

          <div>

            <p className="events-eyebrow">
              UPCOMING EXPERIENCES
            </p>

            <h2>
              {category === "All events"
                ? "Explore all events"
                : category}
            </h2>

          </div>

          <span>
            {filteredEvents.length}{" "}
            {filteredEvents.length === 1
              ? "event"
              : "events"}
          </span>

        </div>

        {/* LOADING */}
        {loading && (
          <div className="events-empty">

            <h3>Loading events...</h3>

            <p>
              Fetching the latest events from Firebase.
            </p>

          </div>
        )}

        {/* ERROR */}
        {!loading && error && (
          <div className="events-empty">

            <h3>Something went wrong</h3>

            <p>{error}</p>

          </div>
        )}

        {/* EVENT CARDS */}
        {!loading &&
          !error &&
          filteredEvents.length > 0 && (

            <div className="events-grid">

              {filteredEvents.map((event) => (

                <article
                  className="events-card"
                  key={event.id}
                >

                  {/* EVENT ART */}
                  <div
                    className={`events-card-art accent-${event.accent}`}
                  >

                    <span className="events-card-category">
                      {event.category}
                    </span>

                    <div className="events-card-date">

                      <strong>{event.date}</strong>

                      <span>{event.month}</span>

                    </div>

                    <span className="events-card-shape shape-one" />

                    <span className="events-card-shape shape-two" />

                  </div>

                  {/* EVENT DETAILS */}
                  <div className="events-card-content">

                    <p className="events-card-college">
                      {event.college}
                    </p>

                    <h3>{event.title}</h3>

                    <div className="events-card-meta">

                      <span>
                        <Icon name="calendar" size={15} />
                        {event.weekday}
                      </span>

                      <span>
                        <Icon name="clock" size={15} />
                        {event.time}
                      </span>

                    </div>

                    <p className="events-card-venue">

                      <Icon name="pin" size={15} />

                      {event.venue}

                    </p>

                    <div className="events-card-meta">

                      <span>
                        {event.mode}
                      </span>

                      <span>
                        {event.fee === 0
                          ? "Free"
                          : `₹${event.fee}`}
                      </span>

                    </div>

                    {/* FOOTER */}
                    <div className="events-card-footer">

                      <div className="events-card-actions">
                        <button
                          className="events-register-button"
                          type="button"
                          disabled={!event.canRegister}
                          title={!event.canRegister
                            ? "This event is not linked to a college account yet"
                            : undefined}
                          onClick={() => registerForEvent(event)}
                        >
                          {!event.canRegister
                            ? "Registration unavailable"
                            : studentActions[user?.uid]?.[event.id]?.registered
                            ? "Registered"
                            : "Register"}
                        </button>
                        <button
                          className="events-interest-button"
                          type="button"
                          disabled={!event.canRegister}
                          title={!event.canRegister
                            ? "This event is not linked to a college account yet"
                            : undefined}
                          onClick={() => toggleInterest(event)}
                        >
                          {!event.canRegister
                            ? "Interest unavailable"
                            : studentActions[user?.uid]?.[event.id]?.interested
                            ? "Interested ✓"
                            : "I'm interested"}
                        </button>
                      </div>

                    </div>

                  </div>

                </article>

              ))}

            </div>
          )}

        {/* NO EVENTS */}
        {!loading &&
          !error &&
          filteredEvents.length === 0 && (

            <div className="events-empty">

              <span>
                <Icon name="search" size={24} />
              </span>

              <h3>No events found</h3>

              <p>
                Try a different search or category.
              </p>

              <button
                type="button"
                onClick={() => {
                  setCategory("All events");
                  setQuery("");
                }}
              >
                View all events
              </button>

            </div>
          )}

      </section>

      {/* FOOTER */}
      <footer className="events-footer">

        <Link className="events-brand" to="/">

          <span className="events-brand-mark">
            <img src={logo} alt="" />
          </span>

          <span>
            Namma<span>Events</span>
          </span>

        </Link>

        <p>
          Your campus. Your community. Your events.
        </p>

        <span>
          © {new Date().getFullYear()} NammaEvents
        </span>

      </footer>

    </main>
  );
}

export default Events;