import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import "./admin.css";

const initialEvents = [
  {
    id: 1,
    title: "Design for Tomorrow",
    category: "Workshop",
    date: "2027-01-18",
    time: "10:00 AM",
    venue: "Innovation Hub",
    registrations: 128,
    status: "Upcoming",
    color: "violet",
  },
  {
    id: 2,
    title: "Campus Founders Meetup",
    category: "Networking",
    date: "2027-01-20",
    time: "4:30 PM",
    venue: "The Commons",
    registrations: 86,
    status: "Upcoming",
    color: "blue",
  },
  {
    id: 3,
    title: "Autumn Music Night",
    category: "Festival",
    date: "2027-01-24",
    time: "6:00 PM",
    venue: "Open Air Theatre",
    registrations: 312,
    status: "Upcoming",
    color: "orange",
  },
  {
    id: 4,
    title: "Introduction to Robotics",
    category: "Workshop",
    date: "2027-01-27",
    time: "11:00 AM",
    venue: "Engineering Block, Room 204",
    registrations: 54,
    status: "Draft",
    color: "green",
  },
];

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
  return new Date(`${date}T12:00:00`).toLocaleDateString("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatTime(time) {
  if (!time.includes(":")) return time;
  const [hours, minutes] = time.split(":");
  return new Date(2000, 0, 1, Number(hours), Number(minutes)).toLocaleTimeString(
    "en",
    { hour: "numeric", minute: "2-digit" }
  );
}

function Admin() {
  const [events, setEvents] = useState(initialEvents);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All events");
  const [showForm, setShowForm] = useState(false);
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState({
    title: "",
    category: "Workshop",
    date: "",
    time: "",
    venue: "",
  });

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
    (total, event) => total + event.registrations,
    0
  );
  const upcomingCount = events.filter(
    (event) => event.status === "Upcoming"
  ).length;

  function handleCreateEvent(event) {
    event.preventDefault();
    const newEvent = {
      ...form,
      id: Date.now(),
      registrations: 0,
      status: "Upcoming",
      color: categoryColors[form.category] || "blue",
    };

    setEvents((currentEvents) => [newEvent, ...currentEvents]);
    setForm({
      title: "",
      category: "Workshop",
      date: "",
      time: "",
      venue: "",
    });
    setShowForm(false);
    setFilter("All events");
    setQuery("");
    setNotice("Event added to this preview.");
    window.setTimeout(() => setNotice(""), 3200);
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
          <span className="admin-nav-link is-disabled" aria-disabled="true" title="Coming soon">
            <Icon name="people" /> Attendees <span className="admin-nav-soon">Soon</span>
          </span>
          <span className="admin-nav-link is-disabled" aria-disabled="true" title="Coming soon">
            <Icon name="chart" /> Insights <span className="admin-nav-soon">Soon</span>
          </span>
        </nav>

        <div className="admin-sidebar-bottom">
          <div className="admin-profile">
            <div className="admin-avatar" aria-hidden="true">A</div>
            <div>
              <strong>Event Admin</strong>
              <span>Workspace</span>
            </div>
            <button className="admin-icon-button" type="button" aria-label="Profile options">
              <Icon name="more" />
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
            <span className="admin-live-indicator"><i /> Preview workspace</span>
            <div className="admin-topbar-avatar" aria-label="Event Admin">A</div>
          </div>
        </header>

        <div className="admin-content">
          <section className="admin-heading">
            <div>
              <p className="admin-eyebrow">EVENT MANAGEMENT</p>
              <h1>Good morning, Admin <span aria-hidden="true">✦</span></h1>
              <p className="admin-subtitle">Here&apos;s what&apos;s happening across your campus.</p>
            </div>
            <button className="admin-create-button" onClick={() => setShowForm(true)} type="button">
              <Icon name="plus" size={19} /> Create event
            </button>
          </section>

          {notice && <p className="admin-notice" role="status">{notice}</p>}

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
              <strong>{totalRegistrations.toLocaleString()}</strong>
              <p><span className="admin-stat-note">Across all events</span></p>
            </article>
            <article className="admin-stat-card admin-highlight-card">
              <div className="admin-stat-top"><span>Needs attention</span><span className="admin-stat-icon stat-icon-gold"><Icon name="chart" /></span></div>
              <strong>{events.filter((event) => event.status === "Draft").length}</strong>
              <p><span className="admin-stat-note">Drafts to review</span></p>
            </article>
          </section>

          <section className="admin-events-panel" id="events">
            <div className="admin-panel-heading">
              <div>
                <div className="admin-title-with-tag">
                  <h2>Your events</h2>
                  <span className="admin-sample-tag">SAMPLE DATA</span>
                </div>
                <p>Manage and keep track of your campus events.</p>
              </div>
              <button className="admin-view-link" type="button" onClick={() => { setFilter("All events"); setQuery(""); }}>
                View all <Icon name="arrow" size={16} />
              </button>
            </div>

            <div className="admin-table-toolbar">
              <div className="admin-event-tabs" role="group" aria-label="Filter events">
                {["All events", "Upcoming", "Draft"].map((status) => (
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
                    <th>STATUS</th>
                    <th><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEvents.map((event) => (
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
                        <span className="admin-registration-count">{event.registrations}</span>
                        <small className="admin-registration-caption">attendees</small>
                      </td>
                      <td><span className={`admin-status status-${event.status.toLowerCase()}`}><i />{event.status}</span></td>
                      <td>
                        <button className="admin-row-menu" type="button" aria-label={`More options for ${event.title}`}>
                          <Icon name="more" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredEvents.length === 0 && (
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
              <span>Updates are saved for this preview only</span>
            </div>
          </section>

          <footer className="admin-footer">
            <span>Made for campus communities</span>
            <span>NammaEvents · Admin preview</span>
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
                <p>Add the essentials to get your event on the calendar.</p>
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
              <div className="admin-modal-actions">
                <button className="admin-cancel-button" onClick={() => setShowForm(false)} type="button">Cancel</button>
                <button className="admin-create-button" type="submit"><Icon name="plus" size={18} /> Add event</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

export default Admin;