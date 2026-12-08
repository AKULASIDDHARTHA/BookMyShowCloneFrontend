import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
  useSearchParams,
} from "react-router-dom";
import {
  ArrowRight,
  ChevronDown,
  Film,
  Search,
  Ticket,
  X,
} from "lucide-react";
import Navbar from "./components/Navbar";

import MovieDetails from "./pages/MovieDetails";

import SeatSelection from "./pages/SeatSelection";
import CustomerLogin from "./pages/customer/CustomerLogin";
import CustomerRegistration from "./pages/customer/CustomerRegistration";
import TheaterLogin from "./pages/theater/TheaterLogin";
import TheaterRegistration from "./pages/theater/TheaterRegistration";
import TheaterDashboard from "./pages/theater/TheaterDashboard";
import Footer from "./components/Footer";
import MovieCard from "./components/MovieCard";

import Home from "./pages/Home";
import AccountLanding from "./pages/AccountLanding";
import TicketConfirmation from "./pages/TicketConfirmation";
import { apiError, customerApi, theaterApi } from "./services/api";
import "./App.css";

function PageHeading({ eyebrow, title, detail, action }) {
  return (
    <div className="page-heading">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        {detail && <p>{detail}</p>}
      </div>
      {action}
    </div>
  );
}
function Notice({ children, type = "error" }) {
  return children ? (
    <div className={`notice ${type}`} role="status">
      {children}
    </div>
  ) : null;
}
function Movies() {
  const [params] = useSearchParams(),
    [query, setQuery] = useState(params.get("q") || ""),
    [movies, setMovies] = useState([]),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    (query.trim() ? theaterApi.searchMovies(query.trim()) : theaterApi.movies())
      .then((d) => {
        if (active) setMovies(Array.isArray(d) ? d : []);
      })
      .catch((e) => {
        if (active) setError(apiError(e));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [query]);
  const languages = [
    ...new Set(
      movies.flatMap((m) =>
        (m.languages || m.language || "")
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean),
      ),
    ),
  ];
  const [language, setLanguage] = useState("All languages");
  const shown = movies.filter(
    (m) =>
      language === "All languages" ||
      (m.languages || m.language || "")
        .toLowerCase()
        .includes(language.toLowerCase()),
  );
  return (
    <main className="page-main">
      <PageHeading
        eyebrow="THE FILM LIBRARY / 01"
        title="Find your next film."
        detail="A good story makes the whole evening."
        action={
          <div className="catalog-count">
            {movies.length.toString().padStart(2, "0")} <span>FILMS</span>
          </div>
        }
      />
      <div className="catalog-tools">
        <label className="catalog-search">
          <Search size={17} />
          <input
            placeholder="Search by title..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setError("");
            }}
          />
          {query && (
            <button
              onClick={() => {
                setQuery("");
                setError("");
              }}
              aria-label="Clear search"
            >
              <X size={15} />
            </button>
          )}
        </label>
        {languages.length > 0 && (
          <label className="language-select">
            <span>{language}</span>
            <ChevronDown size={14} />
            <select
              aria-label="Filter language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              <option>All languages</option>
              {languages.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </label>
        )}
        <span className="catalog-note">A CURATED VIEW OF THE BIG SCREEN</span>
      </div>
      <Notice>{error}</Notice>
      {loading ? (
        <div className="loading-row">
          Loading the film library
          <span className="loader-dot" />
        </div>
      ) : shown.length ? (
        <div className="movie-grid catalog-grid">
          {shown.map((m, i) => (
            <MovieCard key={m.id} movie={m} index={i} />
          ))}
        </div>
      ) : (
        <div className="empty-card">
          <Film />
          <div>
            <strong>
              {error ? "Could not reach the Theater Service" : "No films found"}
            </strong>
            <p>
              {error
                ? "Confirm the backend is available at the configured URL."
                : "Try another title or clear your search."}
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
function Bookings() {
  const [params] = useSearchParams();
  const [id, setId] = useState(params.get("customerId") || "");
  const [lookupId, setLookupId] = useState(params.get("customerId") || "");
  const [requestVersion, setRequestVersion] = useState(0);
  const [tickets, setTickets] = useState([]),
    [ticketView, setTicketView] = useState(params.get("view") === "upcoming" ? "upcoming" : "history"),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!lookupId) return;
    let active = true;
    const request = ticketView === "upcoming" ? customerApi.upcoming(lookupId) : customerApi.history(lookupId);
    request.then((result) => { if (active) { setTickets(Array.isArray(result) ? result : []); setError(""); } })
      .catch((err) => { if (active) { setTickets([]); setError(apiError(err)); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [lookupId, ticketView, requestVersion]);
  async function cancel(ticketId) {
    try {
      await customerApi.cancelTicket(ticketId);
      setLoading(true);
      const result = ticketView === "upcoming" ? await customerApi.upcoming(lookupId) : await customerApi.history(lookupId);
      setTickets(Array.isArray(result) ? result : []);
    } catch (e) {
      setError(apiError(e));
    } finally {
      setLoading(false);
    }
  }
  return (
    <main className="page-main">
      <PageHeading
        eyebrow="THE TICKET STUBS / 01"
        title="Your nights out."
        detail="Find your booking history and upcoming screenings."
      />
      <form className="booking-lookup" onSubmit={(event) => { event.preventDefault(); setLoading(true); setLookupId(id); setRequestVersion((version) => version + 1); }}>
        <label>Customer ID<input inputMode="numeric" required value={id} onChange={(event) => setId(event.target.value)} placeholder="Customer ID from registration response"/></label>
        <button className="button button-red">Find my tickets <ArrowRight size={15}/></button>
      </form>
      <div className="booking-tabs" role="group" aria-label="Ticket view">
        <button type="button" disabled={!lookupId} className={ticketView === "history" ? "active" : ""} onClick={() => { setLoading(true); setTicketView("history"); }}>Ticket history</button>
        <button type="button" disabled={!lookupId} className={ticketView === "upcoming" ? "active" : ""} onClick={() => { setLoading(true); setTicketView("upcoming"); }}>Upcoming tickets</button>
      </div>
      <Notice>{error}</Notice>
      {loading ? (
        <div className="loading-row">
          Finding your ticket stubs
          <span className="loader-dot" />
        </div>
      ) : tickets.length ? (
        <div className="booking-list">
          {tickets.map((t) => (
            <div className="booking-ticket" key={t.id}>
              <div className="ticket-icon">
                <Ticket />
              </div>
              <div>
                <span className="eyebrow">TICKET #{t.id}</span>
                <h3>{t.moviename || "Cinema screening"}</h3>
                <p>
                  {t.date || t.show?.date || "Date unavailable"} ·{" "}
                  {t.showtime || ""} ? Screen {t.screenno ?? "?"} ? Seats{" "}
                  {t.seatno || "?"}
                </p>
              </div>
              <strong>?{t.totalamount ?? "?"}</strong>
              <span className="status-pill">
                {t.ticketStatus || (t.paymentStatus ? "CONFIRMED" : "PENDING")}
              </span>
              <button className="text-link" onClick={() => cancel(t.id)}>
                Cancel ticket
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-card">
          <Ticket />
          <div>
            <strong>
              {ticketView === "upcoming"
                ? "No upcoming tickets were returned"
                : "No ticket history was returned"}
            </strong>
            <p>
              Completed bookings from your customer account will appear here.
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
function AppRoutes() {
  const { pathname } = useLocation();
  const isLanding = pathname === "/";
  return (
    <>
      {!isLanding && <Navbar />}
      <Routes>
        <Route path="/" element={<AccountLanding />} />
        <Route path="/cinema" element={<Home />} />
        <Route path="/movies" element={<Movies />} />
        <Route path="/movies/:id" element={<MovieDetails />} />
        <Route path="/shows/:showId/seats" element={<SeatSelection />} />
        <Route path="/customer/login" element={<CustomerLogin />} />
        <Route path="/customer/register" element={<CustomerRegistration />} />
        <Route path="/customer/dashboard" element={<Navigate to="/bookings" replace />} />
        <Route path="/theater/login" element={<TheaterLogin />} />
        <Route path="/theater/register" element={<TheaterRegistration />} />
        <Route path="/theater/dashboard" element={<TheaterDashboard />} />
        <Route path="/register" element={<Navigate to="/customer/register" replace />} />
        <Route path="/login" element={<Navigate to="/customer/login" replace />} />
        <Route path="/confirmation" element={<TicketConfirmation />} />
        <Route path="/ticket/:ticketId" element={<TicketConfirmation />} />
        <Route path="/bookings" element={<Bookings />} />
        <Route path="/admin" element={<Navigate to="/theater/register" replace />} />
        <Route path="/admin/login" element={<Navigate to="/theater/login" replace />} />
        <Route
          path="*"
          element={
            <main className="page-main">
              <h1>Page not found</h1>
              <Link to="/">Choose account</Link>
            </main>
          }
        />
      </Routes>
      {!isLanding && <Footer />}
    </>
  );
}
function AppShell() { return <BrowserRouter><AppRoutes /></BrowserRouter> }
export default AppShell;














