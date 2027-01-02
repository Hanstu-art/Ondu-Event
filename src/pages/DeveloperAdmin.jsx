import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import {
  equalTo,
  get,
  onValue,
  orderByChild,
  query,
  ref,
  push,
  set,
  update,
} from "firebase/database";

import { useAuth } from "../context/AuthContext";
import { realtimeDB } from "../services/firebase";

import "./admin.css";
import "./developer-admin.css";


function formatDate(date) {
  if (!date) return "Date unavailable";

  const parsed = new Date(`${date}T12:00:00`);

  if (Number.isNaN(parsed.getTime())) {
    return "Date unavailable";
  }

  return parsed.toLocaleDateString("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}


function formatCreatedAt(timestamp) {
  if (!timestamp) return "—";

  const parsed = new Date(Number(timestamp));

  if (Number.isNaN(parsed.getTime())) {
    return "—";
  }

  return parsed.toLocaleDateString("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}


function getCollegeStatus(college) {
  if (college.disabled === true) return "suspended";

  return college.status || "pending";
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
  const [collegeFilter, setCollegeFilter] = useState("all");
  const [search, setSearch] = useState("");

  const [selectedEvent, setSelectedEvent] = useState(null);
  const [showEventForm, setShowEventForm] = useState(false);
  const [savingEvent, setSavingEvent] = useState(false);
  const [createError, setCreateError] = useState("");
  const [eventForm, setEventForm] = useState({
    title: "",
    collegeId: "",
    category: "Workshop",
    date: "",
    time: "",
    venue: "",
    description: "",
  });

  const loading = collegesLoading || eventsLoading;


  // ==========================================
  // LOAD COLLEGES
  // ==========================================

  useEffect(() => {
    const collegesQuery = query(
      ref(realtimeDB, "userProfiles"),
      orderByChild("role"),
      equalTo("college")
    );

    const unsubscribe = onValue(
      collegesQuery,

      (snapshot) => {
        const data = snapshot.val() || {};

        const list = Object.entries(data)
          .map(([id, college]) => ({
            ...college,
            id,
          }))
          .sort((a, b) =>
            (a.collegeName || "").localeCompare(
              b.collegeName || ""
            )
          );

        setColleges(list);
        setCollegesLoading(false);
      },

      (firebaseError) => {
        console.error(firebaseError);

        setError(
          `Unable to load colleges: ${firebaseError.message}`
        );

        setCollegesLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);


  // ==========================================
  // LOAD EVENTS
  // ==========================================

  useEffect(() => {
    const unsubscribe = onValue(
      ref(realtimeDB, "events"),

      (snapshot) => {
        const data = snapshot.val() || {};

        const list = Object.entries(data)
          .filter(([, event]) => event)
          .map(([id, event]) => ({
            ...event,
            id,
            title: event.title || "Untitled event",
            college: event.college || "College not specified",
            venue: event.venue || "Venue not announced",
            date: event.date || "",
          }))
          .sort((a, b) =>
            (a.date || "").localeCompare(b.date || "")
          );

        setEvents(list);
        setEventsLoading(false);
      },

      (firebaseError) => {
        console.error(firebaseError);

        setError(
          `Unable to load events: ${firebaseError.message}`
        );

        setEventsLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);


  // ==========================================
  // LOAD STUDENT ACTIVITY
  // ==========================================

  useEffect(() => {
    const unsubscribers = [];

    events.forEach((event) => {
      const paths = [
        ["registrations", `eventRegistrations/${event.id}`],
        ["interested", `eventInterests/${event.id}`],
      ];

      paths.forEach(([type, path]) => {
        const unsubscribe = onValue(
          ref(realtimeDB, path),

          (snapshot) => {
            setActivity((previous) => ({
              ...previous,

              [event.id]: {
                ...previous[event.id],

                [type]: snapshot.val() || {},
              },
            }));
          },

          (firebaseError) => {
            console.error(firebaseError);
          }
        );

        unsubscribers.push(unsubscribe);
      });
    });

    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
    };
  }, [events]);


  // ==========================================
  // COLLEGE FILTERING
  // ==========================================

  const filteredColleges = useMemo(() => {
    const normalized = search.trim().toLowerCase();

    return colleges.filter((college) => {
      const status = getCollegeStatus(college);

      const matchesFilter =
        collegeFilter === "all" ||
        status === collegeFilter;

      const matchesSearch = [
        college.collegeName,
        college.name,
        college.email,
      ]
        .join(" ")
        .toLowerCase()
        .includes(normalized);

      return matchesFilter && matchesSearch;
    });
  }, [colleges, collegeFilter, search]);


  // ==========================================
  // EVENT FILTERING
  // ==========================================

  const filteredEvents = useMemo(() => {
    const normalized = search.trim().toLowerCase();

    return events.filter((event) =>
      [
        event.title,
        event.college,
        event.venue,
      ]
        .join(" ")
        .toLowerCase()
        .includes(normalized)
    );
  }, [events, search]);


  // ==========================================
  // STATISTICS
  // ==========================================

  const pendingCount = colleges.filter(
    (college) => getCollegeStatus(college) === "pending"
  ).length;

  const approvedCount = colleges.filter(
    (college) => getCollegeStatus(college) === "approved"
  ).length;

  const registrationCount = events.reduce(
    (total, event) =>
      total +
      Object.keys(
        activity[event.id]?.registrations || {}
      ).length,
    0
  );

  const interestedCount = events.reduce(
    (total, event) =>
      total +
      Object.keys(
        activity[event.id]?.interested || {}
      ).length,
    0
  );


  // ==========================================
  // APPROVE / REJECT COLLEGE
  // ==========================================

  async function updateCollegeStatus(college, status) {
    setActionError("");
    setNotice("");

    try {
      await update(
        ref(realtimeDB, `userProfiles/${college.id}`),
        {
          status,

          disabled: false,

          ...(status === "approved"
            ? { approvedAt: Date.now() }
            : {}),

          ...(status === "rejected"
            ? { rejectedAt: Date.now() }
            : {}),
        }
      );

      setNotice(
        `${college.collegeName || "College"} has been ${status}.`
      );
    } catch (firebaseError) {
      console.error(firebaseError);

      setActionError(
        `Unable to update college status: ${firebaseError.message}`
      );
    }
  }


  // ==========================================
  // SUSPEND / RESTORE COLLEGE
  // ==========================================

  async function toggleCollegeAccess(college) {
    setActionError("");
    setNotice("");

    try {
      await update(
        ref(realtimeDB, `userProfiles/${college.id}`),
        {
          disabled: !college.disabled,
        }
      );

      setNotice(
        college.disabled
          ? "College access restored."
          : "College access suspended."
      );
    } catch (firebaseError) {
      console.error(firebaseError);

      setActionError(
        `Unable to update college access: ${firebaseError.message}`
      );
    }
  }


  // ==========================================
  // PUBLISH / UNPUBLISH EVENT
  // ==========================================

  async function toggleEventPublication(event) {
    const willPublish = event.published === false;

    setActionError("");
    setNotice("");

    try {
      await update(
        ref(realtimeDB, `events/${event.id}`),
        {
          published: willPublish,

          status: willPublish
            ? "Upcoming"
            : "Unpublished",
        }
      );

      setNotice(
        `${event.title} ${
          willPublish ? "published" : "unpublished"
        }.`
      );
    } catch (firebaseError) {
      console.error(firebaseError);

      setActionError(
        `Unable to update event: ${firebaseError.message}`
      );
    }
  }


  // ==========================================
  // DELETE EVENT
  // ==========================================

  async function deleteEvent(event) {
    const confirmed = window.confirm(
      `Delete "${event.title}" and all its student activity?`
    );

    if (!confirmed) return;

    setActionError("");
    setNotice("");

    try {
      const programmesSnapshot = await get(
        ref(realtimeDB, "programmes")
      );

      const updates = {
        [`events/${event.id}`]: null,

        [`eventRegistrations/${event.id}`]: null,

        [`eventInterests/${event.id}`]: null,
      };

      Object.entries(
        programmesSnapshot.val() || {}
      ).forEach(([id, programme]) => {
        if (programme?.event_id === event.id) {
          updates[`programmes/${id}`] = null;
        }
      });

      await update(ref(realtimeDB), updates);

      setSelectedEvent(null);

      setNotice(
        `${event.title} was deleted successfully.`
      );
    } catch (firebaseError) {
      console.error(firebaseError);

      setActionError(
        `Unable to delete event: ${firebaseError.message}`
      );
    }
  }


  // ==========================================
  // CREATE EVENT
  // ==========================================

  async function createEvent(event) {
    event.preventDefault();
    setCreateError("");
    setSavingEvent(true);

    const college = colleges.find(
      (item) => item.id === eventForm.collegeId
    );

    if (!college || getCollegeStatus(college) !== "approved") {
      setCreateError("Choose an approved college for this event.");
      setSavingEvent(false);
      return;
    }

    try {
      const eventRef = push(ref(realtimeDB, "events"));
      await set(eventRef, {
        title: eventForm.title.trim(),
        category: eventForm.category,
        date: eventForm.date,
        time: eventForm.time,
        venue: eventForm.venue.trim(),
        description: eventForm.description.trim(),
        college: college.collegeName,
        ownerId: college.id,
        status: "Upcoming",
        published: true,
        createdAt: Date.now(),
      });

      setEventForm({
        title: "",
        collegeId: "",
        category: "Workshop",
        date: "",
        time: "",
        venue: "",
        description: "",
      });
      setShowEventForm(false);
      setNotice("Event created and published.");
    } catch (firebaseError) {
      console.error(firebaseError);
      setCreateError(`Unable to create event: ${firebaseError.message}`);
    } finally {
      setSavingEvent(false);
    }
  }


  // ==========================================
  // STUDENT LIST
  // ==========================================

  function renderStudents(records, emptyMessage) {
    const students = Object.entries(records || {});

    if (students.length === 0) {
      return (
        <p className="admin-activity-empty">
          {emptyMessage}
        </p>
      );
    }

    return (
      <ul>
        {students.map(([uid, student]) => (
          <li key={uid}>
            <span className="admin-student-avatar">
              {(student.name || "S")
                .charAt(0)
                .toUpperCase()}
            </span>

            <span>
              <strong>
                {student.name || "Student"}
              </strong>

              <small>
                {student.email || "Email unavailable"}
              </small>
            </span>
          </li>
        ))}
      </ul>
    );
  }


  // ==========================================
  // DASHBOARD
  // ==========================================

  return (
    <main className="admin-shell">

      {/* SIDEBAR */}

      <aside className="admin-sidebar">

        <Link className="admin-brand" to="/">
          <span className="admin-brand-mark">N</span>

          <span>
            Namma<span>Events</span>
          </span>
        </Link>

        <p className="admin-nav-label">
          PLATFORM
        </p>

        <nav className="admin-nav">

          <button
            className={`admin-nav-link ${
              activeTab === "colleges" ? "is-active" : ""
            }`}
            onClick={() => setActiveTab("colleges")}
            type="button"
          >
            Colleges

            <span className="admin-nav-count">
              {colleges.length}
            </span>
          </button>

          <button
            className={`admin-nav-link ${
              activeTab === "events" ? "is-active" : ""
            }`}
            onClick={() => setActiveTab("events")}
            type="button"
          >
            Events

            <span className="admin-nav-count">
              {events.length}
            </span>
          </button>

        </nav>

        <div className="admin-sidebar-bottom">

          <div className="admin-profile">

            <div className="admin-avatar">D</div>

            <div>
              <strong>
                {profile?.name || "Developer"}
              </strong>

              <span>Platform administrator</span>
            </div>

            <button
              className="admin-icon-button"
              onClick={logout}
              type="button"
            >
              Sign out
            </button>

          </div>

          <Link className="admin-home-link" to="/">
            ← Back to NammaEvents
          </Link>

        </div>

      </aside>


      {/* MAIN CONTENT */}

      <section className="admin-main">

        <header className="admin-topbar">

          <div className="admin-breadcrumb">
            <span>Platform</span>
            <span>/</span>
            <strong>Developer admin</strong>
          </div>

          <span className="developer-access-label">
            Developer access
          </span>

        </header>


        <div className="admin-content">

          {/* PAGE TITLE */}

          <section className="admin-heading">

            <div>
              <p className="admin-eyebrow">
                PLATFORM MANAGEMENT
              </p>

              <h1>Developer dashboard</h1>

              <p className="admin-subtitle">
                Manage college registrations and platform events.
              </p>
            </div>

            <button
              className="admin-create-button"
              onClick={() => {
                setCreateError("");
                setShowEventForm(true);
              }}
              type="button"
              disabled={!colleges.some((college) => getCollegeStatus(college) === "approved")}
              title={!colleges.some((college) => getCollegeStatus(college) === "approved")
                ? "Approve a college before creating an event"
                : "Create an event for an approved college"}
            >
              Create event
            </button>

          </section>


          {/* STATISTICS */}

          <section className="admin-stats">

            <article className="admin-stat-card">
              <div className="admin-stat-top">
                <span>Total Colleges</span>
              </div>

              <strong>{colleges.length}</strong>

              <p>Registered accounts</p>
            </article>


            <article className="admin-stat-card">
              <div className="admin-stat-top">
                <span>Pending Approval</span>
              </div>

              <strong>{pendingCount}</strong>

              <p>Waiting for review</p>
            </article>


            <article className="admin-stat-card">
              <div className="admin-stat-top">
                <span>Approved Colleges</span>
              </div>

              <strong>{approvedCount}</strong>

              <p>Approved accounts</p>
            </article>


            <article className="admin-stat-card">
              <div className="admin-stat-top">
                <span>Total Events</span>
              </div>

              <strong>{events.length}</strong>

              <p>Across the platform</p>
            </article>

          </section>


          {/* NOTIFICATIONS */}

          {(notice || actionError || error) && (
            <p
              className={`admin-notice ${
                actionError || error ? "is-error" : ""
              }`}
              role="status"
            >
              {actionError || error || notice}
            </p>
          )}


          {/* DATA PANEL */}

          <section
            className="admin-events-panel"
            id="platform-data"
          >

            <div className="admin-panel-heading">

              <div>

                <div className="admin-title-with-tag">

                  <h2>
                    {activeTab === "colleges"
                      ? "College Management"
                      : "Event Management"}
                  </h2>

                  <span className="admin-sample-tag">
                    DEVELOPER
                  </span>

                </div>

                <p>
                  {activeTab === "colleges"
                    ? "Review and manage college applications."
                    : "Manage event publication and student activity."}
                </p>

              </div>

            </div>


            {/* TABS AND SEARCH */}

            <div className="admin-table-toolbar">

              <div className="admin-event-tabs">

                <button
                  className={`admin-tab ${
                    activeTab === "colleges" ? "is-selected" : ""
                  }`}
                  onClick={() => setActiveTab("colleges")}
                  type="button"
                >
                  Colleges
                </button>

                <button
                  className={`admin-tab ${
                    activeTab === "events" ? "is-selected" : ""
                  }`}
                  onClick={() => setActiveTab("events")}
                  type="button"
                >
                  Events
                </button>

              </div>


              <label className="admin-search">

                <input
                  type="search"
                  placeholder="Search..."
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                />

              </label>

            </div>


            {/* COLLEGE FILTERS */}

            {activeTab === "colleges" && (

              <div className="admin-event-tabs">

                {[
                  "all",
                  "pending",
                  "approved",
                  "rejected",
                  "suspended",
                ].map((filter) => (

                  <button
                    key={filter}
                    type="button"
                    className={`admin-tab ${
                      collegeFilter === filter
                        ? "is-selected"
                        : ""
                    }`}
                    onClick={() => setCollegeFilter(filter)}
                  >
                    {filter.charAt(0).toUpperCase() +
                      filter.slice(1)}
                  </button>

                ))}

              </div>

            )}


            {/* LOADING */}

            {loading ? (

              <div className="admin-empty-state">
                <strong>Loading platform data...</strong>
                <p>Connecting to Firebase.</p>
              </div>

            ) : activeTab === "colleges" ? (

              /* COLLEGE TABLE */

              <div className="admin-table-wrap">

                <table className="admin-events-table developer-table">

                  <thead>
                    <tr>
                      <th>COLLEGE</th>
                      <th>CONTACT</th>
                      <th>REGISTERED</th>
                      <th>STATUS</th>
                      <th>ACTIONS</th>
                    </tr>
                  </thead>

                  <tbody>

                    {filteredColleges.map((college) => {

                      const status = getCollegeStatus(college);

                      return (

                        <tr key={college.id}>

                          <td>
                            <strong>
                              {college.collegeName ||
                                "College name missing"}
                            </strong>
                          </td>

                          <td>
                            <span>
                              {college.name || "Contact unavailable"}
                            </span>

                            <small className="admin-time">
                              {college.email || "Email unavailable"}
                            </small>
                          </td>

                          <td>
                            {formatCreatedAt(college.createdAt)}
                          </td>

                          <td>
                            <span
                              className={`developer-status ${
                                status === "suspended"
                                  ? "is-suspended"
                                  : ""
                              }`}
                            >
                              {status.toUpperCase()}
                            </span>
                          </td>

                          <td>

                            <div className="developer-event-actions">

                              {status === "pending" && (
                                <>
                                  <button
                                    className="developer-action"
                                    onClick={() =>
                                      updateCollegeStatus(
                                        college,
                                        "approved"
                                      )
                                    }
                                    type="button"
                                  >
                                    Approve
                                  </button>

                                  <button
                                    className="developer-action is-danger"
                                    onClick={() =>
                                      updateCollegeStatus(
                                        college,
                                        "rejected"
                                      )
                                    }
                                    type="button"
                                  >
                                    Reject
                                  </button>
                                </>
                              )}


                              {status === "approved" && (
                                <button
                                  className="developer-action is-danger"
                                  onClick={() =>
                                    toggleCollegeAccess(college)
                                  }
                                  type="button"
                                >
                                  Suspend
                                </button>
                              )}


                              {status === "suspended" && (
                                <button
                                  className="developer-action"
                                  onClick={() =>
                                    toggleCollegeAccess(college)
                                  }
                                  type="button"
                                >
                                  Restore
                                </button>
                              )}


                              {status === "rejected" && (
                                <button
                                  className="developer-action"
                                  onClick={() =>
                                    updateCollegeStatus(
                                      college,
                                      "approved"
                                    )
                                  }
                                  type="button"
                                >
                                  Approve
                                </button>
                              )}

                            </div>

                          </td>

                        </tr>

                      );

                    })}

                  </tbody>

                </table>


                {filteredColleges.length === 0 && (

                  <div className="admin-empty-state">
                    <strong>No college accounts found</strong>
                    <p>There are no matching accounts.</p>
                  </div>

                )}

              </div>

            ) : (

              /* EVENT TABLE */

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

                          <small className="admin-time">
                            {event.venue}
                          </small>
                        </td>

                        <td>{event.college}</td>

                        <td>{formatDate(event.date)}</td>

                        <td>
                          {Object.keys(
                            activity[event.id]?.registrations || {}
                          ).length}
                        </td>

                        <td>
                          {Object.keys(
                            activity[event.id]?.interested || {}
                          ).length}
                        </td>

                        <td>
                          <span
                            className={`developer-status ${
                              event.published === false
                                ? "is-suspended"
                                : ""
                            }`}
                          >
                            {event.published === false
                              ? "Unpublished"
                              : "Published"}
                          </span>
                        </td>

                        <td>

                          <div className="developer-event-actions">

                            <button
                              className="developer-action"
                              onClick={() =>
                                setSelectedEvent(event)
                              }
                              type="button"
                            >
                              Students
                            </button>

                            <button
                              className="developer-action"
                              onClick={() =>
                                toggleEventPublication(event)
                              }
                              type="button"
                            >
                              {event.published === false
                                ? "Publish"
                                : "Unpublish"}
                            </button>

                            <button
                              className="developer-action is-danger"
                              onClick={() =>
                                deleteEvent(event)
                              }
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
                    <p>There are no matching events.</p>
                  </div>

                )}

              </div>

            )}


            <div className="admin-table-footer">

              <span>
                Showing{" "}
                <strong>
                  {activeTab === "colleges"
                    ? filteredColleges.length
                    : filteredEvents.length}
                </strong>
              </span>

              <span>
                Live Firebase synchronization
              </span>

            </div>

          </section>

        </div>

      </section>

      {showEventForm && (
        <div
          className="admin-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowEventForm(false);
            }
          }}
        >
          <section
            className="admin-modal"
            aria-labelledby="developer-event-modal-title"
            aria-modal="true"
            role="dialog"
          >
            <div className="admin-modal-heading">
              <div>
                <p className="admin-eyebrow">PLATFORM LISTING</p>
                <h2 id="developer-event-modal-title">Create an event</h2>
                <p>Publish an event for an approved college.</p>
              </div>
              <button
                className="admin-icon-button"
                type="button"
                onClick={() => setShowEventForm(false)}
                aria-label="Close"
              >
                Close
              </button>
            </div>
            <form className="admin-event-form" onSubmit={createEvent}>
              <label>
                Event name
                <input
                  autoFocus
                  maxLength={80}
                  onChange={(event) => setEventForm((current) => ({
                    ...current,
                    title: event.target.value,
                  }))}
                  placeholder="e.g. Campus arts showcase"
                  required
                  value={eventForm.title}
                />
              </label>
              <label>
                College
                <select
                  onChange={(event) => setEventForm((current) => ({
                    ...current,
                    collegeId: event.target.value,
                  }))}
                  required
                  value={eventForm.collegeId}
                >
                  <option value="">Select an approved college</option>
                  {colleges
                    .filter((college) => getCollegeStatus(college) === "approved")
                    .map((college) => (
                      <option key={college.id} value={college.id}>
                        {college.collegeName || college.name || college.id}
                      </option>
                    ))}
                </select>
              </label>
              <div className="admin-form-row">
                <label>
                  Category
                  <select
                    onChange={(event) => setEventForm((current) => ({
                      ...current,
                      category: event.target.value,
                    }))}
                    value={eventForm.category}
                  >
                    {["Workshop", "Networking", "Festival", "Conference"].map((category) => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Date
                  <input
                    onChange={(event) => setEventForm((current) => ({
                      ...current,
                      date: event.target.value,
                    }))}
                    required
                    type="date"
                    value={eventForm.date}
                  />
                </label>
              </div>
              <div className="admin-form-row">
                <label>
                  Start time
                  <input
                    onChange={(event) => setEventForm((current) => ({
                      ...current,
                      time: event.target.value,
                    }))}
                    required
                    type="time"
                    value={eventForm.time}
                  />
                </label>
                <label>
                  Venue
                  <input
                    maxLength={80}
                    onChange={(event) => setEventForm((current) => ({
                      ...current,
                      venue: event.target.value,
                    }))}
                    placeholder="Building or location"
                    required
                    value={eventForm.venue}
                  />
                </label>
              </div>
              <label>
                Description
                <input
                  maxLength={500}
                  onChange={(event) => setEventForm((current) => ({
                    ...current,
                    description: event.target.value,
                  }))}
                  placeholder="Tell students what to expect"
                  value={eventForm.description}
                />
              </label>
              {createError && <p className="admin-form-error" role="alert">{createError}</p>}
              <div className="admin-modal-actions">
                <button
                  className="admin-cancel-button"
                  onClick={() => setShowEventForm(false)}
                  type="button"
                >
                  Cancel
                </button>
                <button
                  className="admin-create-button"
                  disabled={savingEvent}
                  type="submit"
                >
                  {savingEvent ? "Publishing..." : "Publish event"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* STUDENT ACTIVITY MODAL */}

      {selectedEvent && (

        <div
          className="admin-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedEvent(null);
            }
          }}
        >

          <section
            className="admin-modal admin-activity-modal"
            aria-modal="true"
            role="dialog"
          >

            <div className="admin-modal-heading">

              <div>

                <p className="admin-eyebrow">
                  STUDENT ACTIVITY
                </p>

                <h2>{selectedEvent.title}</h2>

                <p>
                  {selectedEvent.college} ·{" "}
                  {formatDate(selectedEvent.date)}
                </p>

              </div>

              <button
                className="admin-icon-button"
                onClick={() => setSelectedEvent(null)}
                type="button"
              >
                Close
              </button>

            </div>


            <div className="admin-activity-grid">

              <section className="admin-activity-list">

                <h3>
                  Registered students

                  <span>
                    {Object.keys(
                      activity[selectedEvent.id]?.registrations || {}
                    ).length}
                  </span>
                </h3>

                {renderStudents(
                  activity[selectedEvent.id]?.registrations,
                  "No students registered yet."
                )}

              </section>


              <section className="admin-activity-list">

                <h3>
                  Interested students

                  <span>
                    {Object.keys(
                      activity[selectedEvent.id]?.interested || {}
                    ).length}
                  </span>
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