import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  equalTo,
  get,
  onValue,
  orderByChild,
  query as databaseQuery,
  ref,
  update,
} from "firebase/database";
import { useAuth } from "../context/AuthContext";
import { realtimeDB } from "../services/firebase";
import "./admin.css";
import "./developer-admin.css";

function formatDate(date) {
  if (!date) return "Date unavailable";
  const parsed = new Date(`${date}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return "Date unavailable";
  return parsed.toLocaleDateString("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatCreatedAt(timestamp) {
  if (!timestamp) return "—";
  const parsed = new Date(Number(timestamp));
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function DeveloperAdmin() {
  const { profile, logout } = useAuth();
  const [colleges, setColleges] = useState([]);
  const [events, setEvents] = useState([]);
  const [activity, setActivity] = useState({});
  const [collegesLoading, setCollegesLoading] = useState(true);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [activeTab, setActiveTab] = useState("colleges");
  const [search, setSearch] = useState("");
  const [selectedEvent, setSelectedEvent] = useState(null);
  const loading = collegesLoading || eventsLoading;

  useEffect(() => {
    const collegesQuery = databaseQuery(
      ref(realtimeDB, "userProfiles"),
      orderByChild("role"),
      equalTo("college")
    );

    const unsubscribe = onValue(
      collegesQuery,
      (snapshot) => {
        const collegeProfiles = Object.entries(snapshot.val() || {})
          .map(([id, college]) => ({ ...college, id }))
          .sort((a, b) =>
            (a.collegeName || "").localeCompare(b.collegeName || "")
          );
        setColleges(collegeProfiles);
        setCollegesLoading(false);
      },
      (firebaseError) => {
        console.error("Developer college directory error:", firebaseError);
        setError(`Unable to load colleges: ${firebaseError.message}`);
        setCollegesLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const unsubscribe = onValue(
      ref(realtimeDB, "events"),
      (snapshot) => {
        const platformEvents = Object.entries(snapshot.val() || {})
          .filter(([, event]) => event && typeof event === "object")
          .map(([id, event]) => ({
            ...event,
            id,
            title: event.title || "Untitled event",
            college: event.college || "College not specified",
            date: event.date || "",
            venue: event.venue || "Venue not announced",
          }))
          .sort((a, b) => (a.date || "").localeCompare(b.date || ""));
        setEvents(platformEvents);
        setEventsLoading(false);
        setError("");
      },
      (firebaseError) => {
        console.error("Developer events loading error:", firebaseError);
        setError(`Unable to load events: ${firebaseError.message}`);
        setEventsLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const unsubscribers = [];

    events.forEach((event) => {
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
          },
          (firebaseError) => {
            console.error(`Developer event ${kind} loading error:`, firebaseError);
            setError(`Unable to load student activity: ${firebaseError.message}`);
          }
        ));
      });
    });

    return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
  }, [events]);

  const filteredColleges = useMemo(() => {
    const normalized = search.trim().toLowerCase();
    return colleges.filter((college) =>
      `${college.collegeName || ""} ${college.name || ""} ${college.email || ""}`
        .toLowerCase()
        .includes(normalized)
    );
  }, [colleges, search]);

  const filteredEvents = useMemo(() => {
    const normalized = search.trim().toLowerCase();
    return events.filter((event) =>
      `${event.title} ${event.college} ${event.venue}`
        .toLowerCase()
        .includes(normalized)
    );
  }, [events, search]);

  const registrationCount = events.reduce(
    (total, event) =>
      total + Object.keys(activity[event.id]?.registrations || {}).length,
    0
  );
  const interestedCount = events.reduce(
    (total, event) =>
      total + Object.keys(activity[event.id]?.interested || {}).length,
    0
  );

  async function toggleCollegeAccess(college) {
    setActionError("");
    setNotice("");
    try {
      await update(ref(realtimeDB, `userProfiles/${college.id}`), {
        disabled: !college.disabled,
      });
      setNotice(
        `${college.collegeName || "College"} access ${
          college.disabled ? "restored" : "suspended"
        }.`
      );
    } catch (firebaseError) {
      console.error("College access update error:", firebaseError);
      setActionError(`Unable to update college access: ${firebaseError.message}`);
    }
  }

  async function toggleEventPublication(event) {
    const willPublish = event.published === false;
    setActionError("");
    setNotice("");
    try {
      await update(ref(realtimeDB, `events/${event.id}`), {
        published: willPublish,
        status: willPublish ? "Upcoming" : "Unpublished",
      });
      setNotice(`${event.title} ${willPublish ? "published" : "unpublished"}.`);
    } catch (firebaseError) {
      console.error("Event publication update error:", firebaseError);
      setActionError(`Unable to update event publication: ${firebaseError.message}`);
    }
  }

  async function deleteEvent(event) {
    const confirmed = window.confirm(
      `Permanently delete "${event.title}" and its registrations and interest records?`
    );
    if (!confirmed) return;

    setActionError("");
    setNotice("");
    try {
      const programmesSnapshot = await get(ref(realtimeDB, "programmes"));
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
      setNotice(`${event.title} and its student activity were deleted.`);
    } catch (firebaseError) {
      console.error("Event deletion error:", firebaseError);
      setActionError(`Unable to delete event: ${firebaseError.message}`);
    }
  }

  function renderStudents(records, emptyMessage) {
    const students = Object.entries(records || {});
    if (students.length === 0) {
      return <p className="admin-activity-empty">{emptyMessage}</p>;
    }

    return (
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
    );
  }

  return (
    <main className="admin-shell">
      <aside className="admin-sidebar">
        <Link className="admin-brand" to="/" aria-label="NammaEvents home">
          <span className="admin-brand-mark">N</span>
          <span>Namma<span>Events</span></span>
        </Link>
        <p className="admin-nav-label">PLATFORM</p>
        <nav className="admin-nav" aria-label="Developer navigation">
          <a
            className={`admin-nav-link${activeTab === "colleges" ? " is-active" : ""}`}
            href="#platform-data"
            onClick={() => setActiveTab("colleges")}
          >
            Colleges <span className="admin-nav-count">{colleges.length}</span>
          </a>
          <a
            className={`admin-nav-link${activeTab === "events" ? " is-active" : ""}`}
            href="#platform-data"
            onClick={() => setActiveTab("events")}
          >
            Events <span className="admin-nav-count">{events.length}</span>
          </a>
        </nav>
        <div className="admin-sidebar-bottom">
          <div className="admin-profile">
            <div className="admin-avatar" aria-hidden="true">D</div>
            <div>
              <strong>{profile.name || "Developer"}</strong>
              <span>Platform administrator</span>
            </div>
            <button
              className="admin-icon-button"
              onClick={logout}
              type="button"
              aria-label="Sign out"
            >
              Sign out
            </button>
          </div>
          <Link className="admin-home-link" to="/">← Back to NammaEvents</Link>
        </div>
      </aside>

      <section className="admin-main">
        <header className="admin-topbar">
          <div className="admin-breadcrumb">
            <span>Platform</span><span>/</span><strong>Developer admin</strong>
          </div>
          <span className="developer-access-label">Developer access</span>
        </header>

        <div className="admin-content">
          <section className="admin-heading">
            <div>
              <p className="admin-eyebrow">PLATFORM MANAGEMENT</p>
              <h1>Developer dashboard</h1>
              <p className="admin-subtitle">
                Review college accounts, events, registrations, and interest.
              </p>
            </div>
          </section>

          <section className="admin-stats" aria-label="Platform summary">
            <article className="admin-stat-card">
              <div className="admin-stat-top"><span>Colleges</span></div>
              <strong>{colleges.length}</strong>
              <p><span className="admin-stat-note">Registered accounts</span></p>
            </article>
            <article className="admin-stat-card">
              <div className="admin-stat-top"><span>Events</span></div>
              <strong>{events.length}</strong>
              <p><span className="admin-stat-note">Across the platform</span></p>
            </article>
            <article className="admin-stat-card">
              <div className="admin-stat-top"><span>Registrations</span></div>
              <strong>{registrationCount}</strong>
              <p><span className="admin-stat-note">Student sign-ups</span></p>
            </article>
            <article className="admin-stat-card">
              <div className="admin-stat-top"><span>Interested</span></div>
              <strong>{interestedCount}</strong>
              <p><span className="admin-stat-note">Student interest records</span></p>
            </article>
          </section>

          {(notice || actionError || error) && (
            <p className={`admin-notice${actionError || error ? " is-error" : ""}`}
              role={actionError || error ? "alert" : "status"}>
              {actionError || error || notice}
            </p>
          )}

          <section className="admin-events-panel" id="platform-data">
            <div className="admin-panel-heading">
              <div>
                <div className="admin-title-with-tag">
                  <h2>{activeTab === "colleges" ? "College accounts" : "Platform events"}</h2>
                  <span className="admin-sample-tag">DEVELOPER</span>
                </div>
                <p>
                  {activeTab === "colleges"
                    ? "Suspend or restore college workspace access."
                    : "Control event visibility and review student activity."}
                </p>
              </div>
            </div>

            <div className="admin-table-toolbar">
              <div className="admin-event-tabs" role="group" aria-label="Platform data">
                {["colleges", "events"].map((tab) => (
                  <button
                    className={`admin-tab${activeTab === tab ? " is-selected" : ""}`}
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    type="button"
                  >
                    {tab === "colleges" ? "Colleges" : "Events"}
                  </button>
                ))}
              </div>
              <label className="admin-search">
                <span className="sr-only">Search platform data</span>
                <input
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={activeTab === "colleges" ? "Search colleges..." : "Search events..."}
                  type="search"
                  value={search}
                />
              </label>
            </div>

            {loading ? (
              <div className="admin-empty-state" role="status">
                <strong>Loading platform data...</strong>
                <p>Connecting to Firebase.</p>
              </div>
            ) : activeTab === "colleges" ? (
              <div className="admin-table-wrap">
                <table className="admin-events-table developer-table">
                  <thead>
                    <tr>
                      <th>COLLEGE</th>
                      <th>CONTACT</th>
                      <th>REGISTERED</th>
                      <th>ACCESS</th>
                      <th><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredColleges.map((college) => (
                      <tr key={college.id}>
                        <td>
                          <strong>{college.collegeName || "College name missing"}</strong>
                        </td>
                        <td>
                          <span>{college.name || "Contact unavailable"}</span>
                          <small className="admin-time">{college.email || "Email unavailable"}</small>
                        </td>
                        <td>{formatCreatedAt(college.createdAt)}</td>
                        <td>
                          <span className={`developer-status${college.disabled ? " is-suspended" : ""}`}>
                            {college.disabled ? "Suspended" : "Active"}
                          </span>
                        </td>
                        <td>
                          <button
                            className="developer-action"
                            onClick={() => toggleCollegeAccess(college)}
                            type="button"
                          >
                            {college.disabled ? "Restore" : "Suspend"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredColleges.length === 0 && (
                  <div className="admin-empty-state">
                    <strong>No college accounts found</strong>
                    <p>Try a different search.</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-events-table developer-table">
                  <thead>
                    <tr>
                      <th>EVENT</th>
                      <th>COLLEGE</th>
                      <th>DATE</th>
                      <th>REGISTRATIONS</th>
                      <th>INTERESTED</th>
                      <th>VISIBILITY</th>
                      <th>ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredEvents.map((event) => (
                      <tr key={event.id}>
                        <td>
                          <strong>{event.title}</strong>
                          <small className="admin-time">{event.venue}</small>
                        </td>
                        <td>{event.college}</td>
                        <td>{formatDate(event.date)}</td>
                        <td>{Object.keys(activity[event.id]?.registrations || {}).length}</td>
                        <td>{Object.keys(activity[event.id]?.interested || {}).length}</td>
                        <td>
                          <span className={`developer-status${event.published === false ? " is-suspended" : ""}`}>
                            {event.published === false ? "Unpublished" : "Published"}
                          </span>
                        </td>
                        <td>
                          <div className="developer-event-actions">
                            <button
                              className="developer-action"
                              onClick={() => setSelectedEvent(event)}
                              type="button"
                            >
                              Students
                            </button>
                            <button
                              className="developer-action"
                              onClick={() => toggleEventPublication(event)}
                              type="button"
                            >
                              {event.published === false ? "Publish" : "Unpublish"}
                            </button>
                            <button
                              className="developer-action is-danger"
                              onClick={() => deleteEvent(event)}
                              type="button"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredEvents.length === 0 && (
                  <div className="admin-empty-state">
                    <strong>No events found</strong>
                    <p>Try a different search.</p>
                  </div>
                )}
              </div>
            )}
            <div className="admin-table-footer">
              <span>
                Showing <strong>{activeTab === "colleges" ? filteredColleges.length : filteredEvents.length}</strong>
              </span>
              <span>Platform updates sync to Firebase</span>
            </div>
          </section>
        </div>
      </section>

      {selectedEvent && (
        <div
          className="admin-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedEvent(null);
          }}
        >
          <section
            className="admin-modal admin-activity-modal"
            aria-labelledby="developer-activity-title"
            aria-modal="true"
            role="dialog"
          >
            <div className="admin-modal-heading">
              <div>
                <p className="admin-eyebrow">STUDENT ACTIVITY</p>
                <h2 id="developer-activity-title">{selectedEvent.title}</h2>
                <p>{selectedEvent.college} · {formatDate(selectedEvent.date)}</p>
              </div>
              <button
                className="admin-icon-button"
                onClick={() => setSelectedEvent(null)}
                type="button"
                aria-label="Close student activity"
              >
                Close
              </button>
            </div>
            <div className="admin-activity-grid">
              <section className="admin-activity-list">
                <h3>Registered students
                  <span>{Object.keys(activity[selectedEvent.id]?.registrations || {}).length}</span>
                </h3>
                {renderStudents(
                  activity[selectedEvent.id]?.registrations,
                  "No students registered yet."
                )}
              </section>
              <section className="admin-activity-list">
                <h3>Interested students
                  <span>{Object.keys(activity[selectedEvent.id]?.interested || {}).length}</span>
                </h3>
                {renderStudents(
                  activity[selectedEvent.id]?.interested,
                  "No students have shown interest yet."
                )}
              </section>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

export default DeveloperAdmin;
