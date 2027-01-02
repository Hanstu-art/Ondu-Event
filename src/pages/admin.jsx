import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { get, onValue, push, ref, set, update } from "firebase/database";
import { useAuth } from "../context/AuthContext";
import { realtimeDB } from "../services/firebase";
import "./admin.css";

const categoryColors = {
  Workshop: "violet",
  Networking: "blue",
  Festival: "orange",
  Conference: "green",
};

function Icon({ name, size = 18 }) {
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    people: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
    chart: <><path d="M3 3v18h18" /><path d="m19 9-5 5-4-4-5 5" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    arrow: <><path d="M7 17 17 7M7 7h10v10" /></>,
    more: <><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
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

function formatDate(date) {
  if (!date || Number.isNaN(new Date(`${date}T12:00:00`).getTime())) {
    return "Date unavailable";
  }

  return new Date(`${date}T12:00:00`).toLocaleDateString("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatTime(time) {
  if (!time) return "Time unavailable";
  const normalizedTime = String(time);
  if (!normalizedTime.includes(":")) return normalizedTime;
  const [hours, minutes] = normalizedTime.split(":");
  return new Date(2000, 0, 1, Number(hours), Number(minutes)).toLocaleTimeString(
    "en",
    { hour: "numeric", minute: "2-digit" }
  );
}

function Admin() {
  const { user, profile, logout } = useAuth();
  const [events, setEvents] = useState([]);
  const [activity, setActivity] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [activityError, setActivityError] = useState("");
  const [actionError, setActionError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All events");
  const [showForm, setShowForm] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [savingEvent, setSavingEvent] = useState(false);
  const [deletingEventId, setDeletingEventId] = useState("");
  const [createError, setCreateError] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState({
    title: "",
    category: "Workshop",
    date: "",
    time: "",
    venue: "",
    description: "",
  });

  useEffect(() => {
    let eventsData = {};
    let programmesData = {};
    let eventsLoaded = false;
    let programmesLoaded = false;
    let hasError = false;

    function updateEvents() {
      if (!eventsLoaded || !programmesLoaded || hasError) return;

      const programmeTimes = {};
      Object.values(programmesData).forEach((programme) => {
        if (!programme || typeof programme !== "object") return;

        const eventId = programme.event_id;
        if (eventId && programme.time && !programmeTimes[eventId]) {
          programmeTimes[eventId] = programme.time;
        }
      });

      const databaseEvents = Object.entries(eventsData)
        .filter(([, event]) => (
          event &&
          typeof event === "object" &&
          (
            event.ownerId === user.uid ||
            (!event.ownerId && event.college === profile?.collegeName)
          )
        ))
        .map(([id, event]) => ({
          id,
          title: event.title || "Untitled event",
          category: event.category || "Other",
          date: event.date || "",
          time: programmeTimes[id] || event.time || "",
          venue: event.venue || "Venue not announced",
          canManageActivity: event.ownerId === user.uid,
          status: event.published === false
            ? "Unpublished"
            : typeof event.status === "string" ? event.status : "Upcoming",
          color: categoryColors[event.category] || "blue",
        }));

      setEvents(databaseEvents);
      setLoading(false);
      setLoadError("");
    }

    function handleFirebaseError(error) {
      if (hasError) return;
      hasError = true;
      console.error("Firebase events loading error:", error);
      setLoadError(`Unable to load events: ${error.message}`);
      setLoading(false);
    }

    const unsubscribeEvents = onValue(
      ref(realtimeDB, "events"),
      (snapshot) => {
        eventsData = snapshot.val() || {};
        eventsLoaded = true;
        updateEvents();
      },
      handleFirebaseError
    );
    const unsubscribeProgrammes = onValue(
      ref(realtimeDB, "programmes"),
      (snapshot) => {
        programmesData = snapshot.val() || {};
        programmesLoaded = true;
        updateEvents();
      },
      handleFirebaseError
    );

    return () => {
      unsubscribeEvents();
      unsubscribeProgrammes();
    };
  }, [profile?.collegeName, user.uid]);

  useEffect(() => {
    const unsubscribers = [];

    events.forEach((event) => {
      if (!event.canManageActivity) return;

      [
        ["registrations", `eventRegistrations/${event.id}`],
        ["interested", `eventInterests/${event.id}`],
      ].forEach(([kind, path]) => {
        unsubscribers.push(onValue(
          ref(realtimeDB, path),
          (snapshot) => {
            setActivity((current) => ({
              ...current,
              [event.id]: {
                ...current[event.id],
                [kind]: snapshot.val() || {},
              },
            }));
            setActivityError("");
          },
          (error) => {
            console.error(`Unable to load event ${kind}:`, error);
            setActivityError(`Unable to load student ${kind}: ${error.message}`);
          }
        ));
      });
    });

    return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
  }, [events]);

  const filteredEvents = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return events.filter((event) => {
      const matchesQuery =
        !normalizedQuery ||
        `${event.title} ${event.category} ${event.venue}`
          .toLowerCase()
          .includes(normalizedQuery);
      const matchesFilter =
        filter === "All events" || event.status === filter;

      return matchesQuery && matchesFilter;
    });
  }, [events, filter, query]);

  const totalRegistrations = events.reduce(
    (total, event) =>
      total + Object.keys(activity[event.id]?.registrations || {}).length,
    0
  );
  const totalInterested = events.reduce(
    (total, event) =>
      total + Object.keys(activity[event.id]?.interested || {}).length,
    0
  );
  const upcomingCount = events.filter(
    (event) => event.status === "Upcoming"
  ).length;

  async function handleCreateEvent(event) {
    event.preventDefault();
    setCreateError("");
    setSavingEvent(true);

    try {
      const eventRef = push(ref(realtimeDB, "events"));
      await set(eventRef, {
        title: form.title.trim(),
        category: form.category,
        date: form.date,
        time: form.time,
        venue: form.venue.trim(),
        description: form.description.trim(),
        college: profile.collegeName,
        ownerId: user.uid,
        status: "Upcoming",
        createdAt: Date.now(),
      });

      setForm({
        title: "",
        category: "Workshop",
        date: "",
        time: "",
        venue: "",
        description: "",
      });
      setShowForm(false);
      setFilter("All events");
      setQuery("");
      setNotice("Event published and visible in the events directory.");
    } catch (error) {
      console.error("Event creation error:", error);
      setCreateError(`Unable to create event: ${error.message}`);
    } finally {
      setSavingEvent(false);
    }
  }

  async function handleDeleteEvent(event) {
    const confirmed = window.confirm(
      `Delete "${event.title}" and all its student activity?`
    );

    if (!confirmed) return;

    setActionError("");
    setNotice("");
    setDeletingEventId(event.id);

    try {
      const programmesSnapshot = await get(
        ref(realtimeDB, "programmes")
      );
      const updates = {
        [`events/${event.id}`]: null,
        [`eventRegistrations/${event.id}`]: null,
        [`eventInterests/${event.id}`]: null,
      };

      Object.entries(programmesSnapshot.val() || {}).forEach(([id, programme]) => {
        if (programme?.event_id === event.id) {
          updates[`programmes/${id}`] = null;
        }
      });

      await update(ref(realtimeDB), updates);
      setSelectedEvent(null);
      setNotice(`${event.title} was deleted successfully.`);
    } catch (error) {
      console.error("Event deletion error:", error);
      setActionError(`Unable to delete event: ${error.message}`);
    } finally {
      setDeletingEventId("");
    }
  }

  return (
    <main className="admin-shell">
      <aside className="admin-sidebar">
        <Link className="admin-brand" to="/" aria-label="NammaEvents home">
          <span className="admin-brand-mark">N</span>
          <span>Namma<span>Events</span></span>
        </Link>

        <p className="admin-nav-label">WORKSPACE</p>
        <nav className="admin-nav" aria-label="Admin navigation">
          <a className="admin-nav-link" href="#overview">
            <Icon name="grid" /> Overview
          </a>
          <a className="admin-nav-link is-active" href="#events">
            <Icon name="calendar" /> Events
            <span className="admin-nav-count">{events.length}</span>
          </a>
          <a className="admin-nav-link" href="#events">
            <Icon name="people" /> Students
          </a>
          <span className="admin-nav-link is-disabled" aria-disabled="true" title="Coming soon">
            <Icon name="chart" /> Insights <span className="admin-nav-soon">Soon</span>
          </span>
        </nav>

        <div className="admin-sidebar-bottom">
          <div className="admin-profile">
            <div className="admin-avatar" aria-hidden="true">
              {(profile.name || profile.collegeName || "C").charAt(0).toUpperCase()}
            </div>
            <div>
              <strong>{profile.name || "College admin"}</strong>
              <span>{profile.collegeName}</span>
            </div>
            <button className="admin-icon-button" onClick={logout} type="button" aria-label="Sign out">
              <Icon name="close" />
            </button>
          </div>
          <Link className="admin-home-link" to="/">← Back to NammaEvents</Link>
        </div>
      </aside>

      <section className="admin-main" id="overview">
        <header className="admin-topbar">
          <div className="admin-breadcrumb">
            <span>Workspace</span><span>/</span><strong>Events</strong>
          </div>
          <div className="admin-topbar-actions">
            <span className="admin-live-indicator"><i /> Live database</span>
            <div className="admin-topbar-avatar" aria-label={profile.name || "College admin"}>
              {(profile.name || profile.collegeName || "C").charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <div className="admin-content">
          <section className="admin-heading">
            <div>
              <p className="admin-eyebrow">EVENT MANAGEMENT</p>
              <h1>Welcome, {profile.collegeName || "your college"} <span aria-hidden="true"></span></h1>
              <p className="admin-subtitle">
                Manage events and student activity for {profile.collegeName || "your college"}.
              </p>
            </div>
            <button className="admin-create-button" onClick={() => setShowForm(true)} type="button">
              <Icon name="plus" size={19} /> Create event
            </button>
          </section>

          <section className="admin-stats" aria-label="Event summary">
            <article className="admin-stat-card">
              <div className="admin-stat-top"><span>Total events</span><span className="admin-stat-icon stat-icon-blue"><Icon name="calendar" /></span></div>
              <strong>{events.length}</strong>
              <p><span className="admin-stat-note">Across your workspace</span></p>
            </article>
            <article className="admin-stat-card">
              <div className="admin-stat-top"><span>Upcoming</span><span className="admin-stat-icon stat-icon-green"><Icon name="clock" /></span></div>
              <strong>{upcomingCount}</strong>
              <p><span className="admin-status-dot" /> Ready for attendees</p>
            </article>
            <article className="admin-stat-card">
              <div className="admin-stat-top"><span>Registrations</span><span className="admin-stat-icon stat-icon-violet"><Icon name="people" /></span></div>
              <strong>{totalRegistrations}</strong>
              <p><span className="admin-stat-note">Student event registrations</span></p>
            </article>
            <article className="admin-stat-card admin-highlight-card">
              <div className="admin-stat-top"><span>Interested</span><span className="admin-stat-icon stat-icon-gold"><Icon name="chart" /></span></div>
              <strong>{totalInterested}</strong>
              <p><span className="admin-stat-note">Students following your events</span></p>
            </article>
          </section>

          {(notice || activityError || actionError) && (
            <p
              className={`admin-notice${actionError ? " is-error" : ""}`}
              role={activityError || actionError ? "alert" : "status"}
            >
              {actionError || activityError || notice}
            </p>
          )}

          <section className="admin-events-panel" id="events">
            <div className="admin-panel-heading">
              <div>
                <div className="admin-title-with-tag">
                  <h2>Your events</h2>
                  <span className="admin-sample-tag">LIVE DATA</span>
                </div>
                <p>Manage and keep track of your campus events.</p>
              </div>
              <button className="admin-view-link" type="button" onClick={() => { setFilter("All events"); setQuery(""); }}>
                View all <Icon name="arrow" size={16} />
              </button>
            </div>

            <div className="admin-table-toolbar">
              <div className="admin-event-tabs" role="group" aria-label="Filter events">
                {["All events", "Upcoming", "Draft", "Unpublished"].map((status) => (
                  <button
                    className={`admin-tab${filter === status ? " is-selected" : ""}`}
                    key={status}
                    onClick={() => setFilter(status)}
                    type="button"
                  >
                    {status}
                    {status === "All events" && <span>{events.length}</span>}
                  </button>
                ))}
              </div>
              <label className="admin-search">
                <Icon name="search" size={17} />
                <span className="sr-only">Search events</span>
                <input
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search events..."
                  type="search"
                  value={query}
                />
                <kbd>/</kbd>
              </label>
            </div>

            <div className="admin-table-wrap">
              <table className="admin-events-table">
                <thead>
                  <tr>
                    <th>EVENT</th>
                    <th>DATE &amp; TIME</th>
                    <th>REGISTRATIONS</th>
                    <th>INTERESTED</th>
                    <th>STATUS</th>
                    <th><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {!loading && !loadError && filteredEvents.map((event) => (
                    <tr key={event.id}>
                      <td>
                        <div className="admin-event-name-cell">
                          <span className={`admin-event-marker marker-${event.color}`} />
                          <span>
                            <strong>{event.title}</strong>
                            <small><Icon name="pin" size={13} /> {event.venue}</small>
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className="admin-date">{formatDate(event.date)}</span>
                        <small className="admin-time">{formatTime(event.time)}</small>
                      </td>
                      <td>
                        <span className="admin-registration-count">
                          {event.canManageActivity
                            ? Object.keys(activity[event.id]?.registrations || {}).length
                            : "—"}
                        </span>
                        <small className="admin-registration-caption">students</small>
                      </td>
                      <td>
                        <span className="admin-registration-count">
                          {event.canManageActivity
                            ? Object.keys(activity[event.id]?.interested || {}).length
                            : "—"}
                        </span>
                        <small className="admin-registration-caption">students</small>
                      </td>
                      <td><span className={`admin-status status-${event.status.toLowerCase()}`}><i />{event.status}</span></td>
                      <td>
                        <div className="admin-event-row-actions">
                          <button
                            className="admin-view-link"
                            onClick={() => setSelectedEvent(event)}
                            type="button"
                            disabled={!event.canManageActivity}
                            title={event.canManageActivity
                              ? "View registered and interested students"
                              : "This event is not linked to your college account"}
                          >
                            View students
                          </button>
                          {event.canManageActivity && (
                            <button
                              className="admin-delete-event-button"
                              onClick={() => handleDeleteEvent(event)}
                              type="button"
                              disabled={deletingEventId === event.id}
                            >
                              {deletingEventId === event.id ? "Deleting..." : "Delete"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {loading && (
                <div className="admin-empty-state" role="status">
                  <strong>Loading events...</strong>
                  <p>Fetching the latest events from Firebase.</p>
                </div>
              )}
              {loadError && (
                <div className="admin-empty-state" role="alert">
                  <strong>Unable to load events</strong>
                  <p>{loadError}</p>
                </div>
              )}
              {!loading && !loadError && filteredEvents.length === 0 && (
                <div className="admin-empty-state">
                  <span><Icon name="search" size={22} /></span>
                  <strong>No events found</strong>
                  <p>Try another search or clear your filters.</p>
                  <button type="button" onClick={() => { setQuery(""); setFilter("All events"); }}>Clear filters</button>
                </div>
              )}
            </div>
            <div className="admin-table-footer">
              <span>Showing <strong>{filteredEvents.length}</strong> of <strong>{events.length}</strong> events</span>
              <span>Student activity updates live</span>
            </div>
          </section>

          <footer className="admin-footer">
            <span>Made for campus communities</span>
            <span>NammaEvents · Event admin</span>
          </footer>
        </div>
      </section>

      {showForm && (
        <div className="admin-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setShowForm(false);
        }}>
          <section className="admin-modal" aria-labelledby="admin-modal-title" aria-modal="true" role="dialog">
            <div className="admin-modal-heading">
              <div>
                <p className="admin-eyebrow">NEW LISTING</p>
                <h2 id="admin-modal-title">Create an event</h2>
                <p>Publish an event to your college&apos;s public directory.</p>
              </div>
              <button className="admin-icon-button" type="button" onClick={() => setShowForm(false)} aria-label="Close">
                <Icon name="close" />
              </button>
            </div>
            <form className="admin-event-form" onSubmit={handleCreateEvent}>
              <label>
                Event name
                <input autoFocus maxLength={80} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="e.g. Campus arts showcase" required value={form.title} />
              </label>
              <div className="admin-form-row">
                <label>
                  Category
                  <select onChange={(event) => setForm({ ...form, category: event.target.value })} value={form.category}>
                    {Object.keys(categoryColors).map((category) => <option key={category}>{category}</option>)}
                  </select>
                </label>
                <label>
                  Date
                  <input onChange={(event) => setForm({ ...form, date: event.target.value })} required type="date" value={form.date} />
                </label>
              </div>
              <div className="admin-form-row">
                <label>
                  Start time
                  <input onChange={(event) => setForm({ ...form, time: event.target.value })} required type="time" value={form.time} />
                </label>
                <label>
                  Venue
                  <input maxLength={80} onChange={(event) => setForm({ ...form, venue: event.target.value })} placeholder="Building or location" required value={form.venue} />
                </label>
              </div>
              <label>
                Description
                <input maxLength={500} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Tell students what to expect" value={form.description} />
              </label>
              {createError && <p className="admin-form-error" role="alert">{createError}</p>}
              <div className="admin-modal-actions">
                <button className="admin-cancel-button" onClick={() => setShowForm(false)} type="button">Cancel</button>
                <button className="admin-create-button" disabled={savingEvent} type="submit">
                  <Icon name="plus" size={18} /> {savingEvent ? "Publishing..." : "Publish event"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
      {selectedEvent && (
        <div
          className="admin-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedEvent(null);
          }}
        >
          <section
            className="admin-modal admin-activity-modal"
            aria-labelledby="admin-activity-title"
            aria-modal="true"
            role="dialog"
          >
            <div className="admin-modal-heading">
              <div>
                <p className="admin-eyebrow">STUDENT ACTIVITY</p>
                <h2 id="admin-activity-title">{selectedEvent.title}</h2>
                <p>
                  {formatDate(selectedEvent.date)} · {selectedEvent.venue}
                </p>
              </div>
              <button
                className="admin-icon-button"
                onClick={() => setSelectedEvent(null)}
                type="button"
                aria-label="Close student activity"
              >
                <Icon name="close" />
              </button>
            </div>
            <div className="admin-activity-grid">
              {[
                ["Registered students", selectedEvent.canManageActivity
                  ? activity[selectedEvent.id]?.registrations
                  : null],
                ["Interested students", selectedEvent.canManageActivity
                  ? activity[selectedEvent.id]?.interested
                  : null],
              ].map(([title, records]) => {
                const students = Object.entries(records || {});

                return (
                  <section className="admin-activity-list" key={title}>
                    <h3>{title} <span>{students.length}</span></h3>
                    {!selectedEvent.canManageActivity ? (
                      <p className="admin-activity-empty">
                        This older event is not linked to your account. Student activity is unavailable.
                      </p>
                    ) : students.length === 0 ? (
                      <p className="admin-activity-empty">No students yet.</p>
                    ) : (
                      <ul>
                        {students.map(([uid, student]) => (
                          <li key={uid}>
                            <span className="admin-student-avatar">
                              {(student.name || "S").charAt(0).toUpperCase()}
                            </span>
                            <span>
                              <strong>{student.name || "Student"}</strong>
                              <small>{student.email || "Email unavailable"}</small>
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

export default Admin;