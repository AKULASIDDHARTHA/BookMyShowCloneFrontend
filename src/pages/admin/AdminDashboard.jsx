import { useEffect, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { apiError, theaterApi } from '../../services/api'
function PageHeading({ eyebrow, title, detail, action }) { return <div className="page-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1>{detail && <p>{detail}</p>}</div>{action}</div> }
function Notice({ children, type = 'error' }) { return children ? <div className={`notice ${type}`} role="status">{children}</div> : null }
export default function AdminDashboard() {
  const blankMovie = {
    title: "",
    description: "",
    moviecast: "",
    duration: "",
    language: "",
  };
  const blankShow = {
    title: "",
    description: "",
    date: "",
    time: "",
    language: "",
    duration: "",
    screenno: "",
    movieId: "",
    price: "",
    capacity: "",
  };
  const blankTheater = {
    name: "",
    description: "",
    city: "",
    contactnumber: "",
    mailid: "",
    totalscreens: "",
    street: "",
    area: "",
    state: "",
    pincode: "",
  };
  const [movies, setMovies] = useState([]),
    [shows, setShows] = useState([]),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [editing, setEditing] = useState(null),
    [form, setForm] = useState(blankMovie),
    [movieSearch, setMovieSearch] = useState(""),
    [theaterId, setTheaterId] = useState(""),
    [showForm, setShowForm] = useState(blankShow),
    [theater, setTheater] = useState(null),
    [theaterForm, setTheaterForm] = useState(blankTheater);
  async function refresh() {
    try {
      setMovies(await theaterApi.movies());
    } catch (e) {
      setError(apiError(e));
    }
  }
  async function searchMovies(e) {
    e.preventDefault();
    if (!movieSearch.trim()) return refresh();
    setError("");
    try {
      const result = await theaterApi.searchAdminMovies(movieSearch.trim());
      setMovies(Array.isArray(result) ? result : []);
    } catch (e) {
      setError(apiError(e));
    }
  }
  useEffect(() => {
    theaterApi
      .movies()
      .then(setMovies)
      .catch((e) => setError(apiError(e)));
  }, []);
  async function save(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      const data = { ...form, duration: Number(form.duration) };
      if (editing) await theaterApi.updateMovie({ id: editing, ...data });
      else await theaterApi.createMovie(data);
      setMessage("Movie saved to the catalog.");
      setEditing(null);
      setForm(blankMovie);
      refresh();
    } catch (e) {
      setError(apiError(e));
    }
  }
  async function remove(id) {
    try {
      await theaterApi.deleteMovie(id);
      setMessage("Movie removed from the catalog.");
      refresh();
    } catch (e) {
      setError(apiError(e));
    }
  }
  async function loadShows(e) {
    e.preventDefault();
    setError("");
    try {
      setShows(await theaterApi.allShows(Number(theaterId)));
    } catch (e) {
      setError(apiError(e));
    }
  }
  async function saveShow(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      await theaterApi.createShow(Number(theaterId), {
        ...showForm,
        duration: Number(showForm.duration),
        screenno: Number(showForm.screenno),
        movieId: Number(showForm.movieId),
        price: Number(showForm.price),
        capacity: Number(showForm.capacity),
      });
      setMessage("Show created.");
      setShowForm(blankShow);
      loadShows({ preventDefault() {} });
    } catch (e) {
      setError(apiError(e));
    }
  }
  async function toggleStatus(show) {
    const status =
      (show.status || "ACTIVE").toUpperCase() === "ACTIVE"
        ? "INACTIVE"
        : "ACTIVE";
    try {
      await theaterApi.updateShowStatus(show.id, status);
      setMessage(`Show ${show.id} marked ${status.toLowerCase()}.`);
      loadShows({ preventDefault() {} });
    } catch (e) {
      setError(apiError(e));
    }
  }
  async function lookupTheater(e) {
    e.preventDefault();
    setError("");
    try {
      const result = await theaterApi.findTheater(Number(theaterId));
      setTheater(result);
      setTheaterForm({
        ...blankTheater,
        ...result,
        address: undefined,
        street: result.address?.street || "",
        area: result.address?.area || "",
        state: result.address?.state || "",
        pincode: result.address?.pincode || "",
      });
    } catch (e) {
      setError(apiError(e));
    }
  }
  async function saveTheater(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    const body = {
      name: theaterForm.name,
      description: theaterForm.description,
      city: theaterForm.city,
      contactnumber: Number(theaterForm.contactnumber),
      mailid: theaterForm.mailid,
      totalscreens: Number(theaterForm.totalscreens),
    };
    try {
      const result = theater
        ? await theaterApi.updateTheater(Number(theater.id), body)
        : await theaterApi.createTheater({
            ...body,
            address: {
              street: theaterForm.street,
              area: theaterForm.area,
              city: theaterForm.city,
              state: theaterForm.state,
              pincode: theaterForm.pincode,
            },
          });
      setTheater(result);
      setTheaterId(result.id || theaterId);
      setMessage(theater ? "Theater updated." : "Theater created.");
    } catch (e) {
      setError(apiError(e));
    }
  }
  async function removeTheater() {
    try {
      await theaterApi.deleteTheater(Number(theater.id));
      setMessage("Theater deleted.");
      setTheater(null);
      setTheaterForm(blankTheater);
    } catch (e) {
      setError(apiError(e));
    }
  }
  return (
    <main className="page-main admin-page">
      <PageHeading
        eyebrow="THE PROJECTION BOOTH / 01"
        title="Studio console."
        detail="Catalog and screening tools connected to the Theater Service."
        action={
          <span className="admin-badge">
            <span className="live-dot" /> API CONNECTED
          </span>
        }
      />
      <Notice>{error}</Notice>
      <Notice type="success">{message}</Notice>
      <div className="admin-layout">
        <section className="admin-panel">
          <span className="eyebrow">CATALOG MANAGEMENT</span>
          <h2>{editing ? "Edit film" : "Add a film"}</h2>
          <form className="admin-form" onSubmit={save}>
            {[
              ["title", "Title"],
              ["description", "Description"],
              ["moviecast", "Cast"],
              ["duration", "Duration in minutes"],
              ["language", "Language"],
            ].map(([key, label]) => (
              <label key={key}>
                {label}
                {key === "description" ? (
                  <textarea
                    required
                    value={form[key]}
                    onChange={(e) =>
                      setForm({ ...form, [key]: e.target.value })
                    }
                  />
                ) : (
                  <input
                    required
                    value={form[key]}
                    onChange={(e) =>
                      setForm({ ...form, [key]: e.target.value })
                    }
                  />
                )}
              </label>
            ))}
            <div className="button-row">
              <button className="button button-red">
                {editing ? "Save changes" : "Create movie"}{" "}
                <ArrowRight size={15} />
              </button>
              {editing && (
                <button
                  type="button"
                  className="button button-quiet"
                  onClick={() => {
                    setEditing(null);
                    setForm(blankMovie);
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>
        <section className="admin-panel">
          <span className="eyebrow">CURRENT CATALOG</span>
          <h2>{movies.length} films</h2>
          <form className="show-admin-toolbar" onSubmit={searchMovies}>
            <label>
              Search movies
              <input value={movieSearch} onChange={(e) => setMovieSearch(e.target.value)} placeholder="Movie title" />
            </label>
            <button className="button button-quiet">Search</button>
            {movieSearch && <button type="button" className="button button-quiet" onClick={() => { setMovieSearch(""); refresh(); }}>Clear</button>}
          </form>
          {movies.map((m) => (
            <div className="admin-movie" key={m.id}>
              <div>
                <strong>{m.title}</strong>
                <span>
                  {m.languages || m.language} Â· {m.duration} min
                </span>
              </div>
              <button
                onClick={() => {
                  setEditing(m.id);
                  setForm({
                    title: m.title || "",
                    description: m.description || "",
                    moviecast: m.moviecast || "",
                    duration: m.duration || "",
                    language: m.languages || m.language || "",
                  });
                }}
              >
                Edit
              </button>
              <button onClick={() => remove(m.id)}>Remove</button>
            </div>
          ))}
          {!movies.length && (
            <p className="muted">No films returned from the catalog.</p>
          )}
        </section>
      </div>
      <section className="admin-panel admin-screening theater-panel">
        <span className="eyebrow">THEATER MANAGEMENT</span>
        <h2>
          {theater ? `Theater #${theater.id}` : "Create or find a theater"}
        </h2>
        <form className="show-admin-toolbar" onSubmit={lookupTheater}>
          <label>
            Theater ID
            <input
              required
              value={theaterId}
              onChange={(e) => setTheaterId(e.target.value)}
              placeholder="Theater ID"
            />
          </label>
          <button className="button button-quiet">Find theater</button>
        </form>
        <form className="theater-create-grid" onSubmit={saveTheater}>
          {[
            ["name", "Theater name"],
            ["description", "Description"],
            ["city", "City"],
            ["contactnumber", "Contact number"],
            ["mailid", "Email"],
            ["totalscreens", "Total screens"],
            ["street", "Street"],
            ["area", "Area"],
            ["state", "State"],
            ["pincode", "PIN code"],
          ].map(([key, label]) => (
            <label key={key}>
              {label}
              <input
                required
                value={theaterForm[key] || ""}
                onChange={(e) =>
                  setTheaterForm({ ...theaterForm, [key]: e.target.value })
                }
              />
            </label>
          ))}
          <div className="button-row">
            <button className="button button-red">
              {theater ? "Update theater" : "Create theater"}{" "}
              <ArrowRight size={14} />
            </button>
            {theater && (
              <button
                type="button"
                className="button button-quiet"
                onClick={removeTheater}
              >
                Delete theater
              </button>
            )}
          </div>
        </form>
      </section>
      <section className="admin-panel admin-screening">
        <span className="eyebrow">SCREENING MANAGEMENT</span>
        <h2>Create and manage shows</h2>
        <p className="admin-footnote">
          The service has no theater list endpoint. Use the theater ID above or
          an ID from backend data.
        </p>
        <form className="show-admin-toolbar" onSubmit={loadShows}>
          <label>
            Theater ID
            <input
              required
              value={theaterId}
              onChange={(e) => setTheaterId(e.target.value)}
              placeholder="Theater ID"
            />
          </label>
          <button className="button button-quiet">Load shows</button>
        </form>
        <form className="show-create-grid" onSubmit={saveShow}>
          {[
            ["title", "Movie title"],
            ["description", "Description"],
            ["movieId", "Movie ID"],
            ["date", "Date"],
            ["time", "Time"],
            ["language", "Language"],
            ["duration", "Duration"],
            ["screenno", "Screen number"],
            ["price", "Ticket price"],
            ["capacity", "Seat capacity"],
          ].map(([key, label]) => (
            <label key={key}>
              {label}
              <input
                required
                type={
                  key === "date"
                    ? "date"
                    : key === "time"
                      ? "time"
                      : [
                            "duration",
                            "screenno",
                            "movieId",
                            "price",
                            "capacity",
                          ].includes(key)
                        ? "number"
                        : "text"
                }
                value={showForm[key]}
                onChange={(e) =>
                  setShowForm({ ...showForm, [key]: e.target.value })
                }
              />
            </label>
          ))}
          <button className="button button-red">
            Create show <ArrowRight size={14} />
          </button>
        </form>
        {shows.map((show) => (
          <div className="admin-movie" key={show.id}>
            <div>
              <strong>
                {show.title} Â· {show.date} Â· {show.time}
              </strong>
              <span>
                Screen {show.screenno} Â· {show.language} Â·{" "}
                {show.status || "Status unavailable"}
              </span>
            </div>
            <button onClick={() => toggleStatus(show)}>Toggle status</button>
          </div>
        ))}
      </section>
      <div className="admin-footnote">
        No admin authentication is implemented because the backend does not
        provide an admin login endpoint.
      </div>
    </main>
  );
}

