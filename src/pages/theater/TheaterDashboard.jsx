import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Building2, Clapperboard, Film, LayoutDashboard, LogOut, Pencil, Plus, Search, Ticket, Trash2 } from 'lucide-react'
import { apiError, theaterApi } from '../../services/api'
import { clearTheaterSession, getTheaterSession, saveTheaterSession } from '../../services/accountSession'

const emptyMovie = { title: '', description: '', moviecast: '', duration: '', language: '' }
const emptyShow = { description: '', date: '', time: '', language: '', duration: '', screenno: '', movieId: '', price: '', capacity: '' }
const profileFields = [['name', 'Theater name'], ['description', 'Description'], ['city', 'City'], ['contactnumber', 'Contact number'], ['mailid', 'Business email'], ['totalscreens', 'Total screens']]

function Notice({ children, type = 'error' }) {
  return children ? <div className={`notice ${type}`} role="status">{children}</div> : null
}

function addressLabel(address) {
  if (!address) return 'Address not provided'
  return [address.street, address.area, address.city, address.state, address.pincode].filter(Boolean).join(', ') || 'Address not provided'
}

function isEmptyResult(error) {
  return /NO SHOWS|NO MOVIES|NOT FOUND/i.test(apiError(error))
}

export default function TheaterDashboard() {
  const location = useLocation()
  const navigate = useNavigate()
  const [theater, setTheater] = useState(() => location.state?.theater || getTheaterSession())
  const [movies, setMovies] = useState([])
  const [shows, setShows] = useState([])
  const [loading, setLoading] = useState(Boolean((location.state?.theater || getTheaterSession())?.id))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [movieForm, setMovieForm] = useState(emptyMovie)
  const [editingMovie, setEditingMovie] = useState(null)
  const [movieSearch, setMovieSearch] = useState('')
  const [movieId, setMovieId] = useState('')
  const [showForm, setShowForm] = useState(emptyShow)
  const [showSearch, setShowSearch] = useState({ mode: 'all', value: '' })
  const [editingShow, setEditingShow] = useState(null)
  const [showEditForm, setShowEditForm] = useState({ date: '', time: '', screenno: '' })
  const [profileForm, setProfileForm] = useState({})
  const [seatInfo, setSeatInfo] = useState({})
  const [seatErrors, setSeatErrors] = useState({})

  const refreshMovies = useCallback(async () => {
    const result = await theaterApi.adminMovies()
    setMovies(Array.isArray(result) ? result : [])
  }, [])

  const refreshShows = useCallback(async (quiet = false) => {
    if (!theater?.id) return
    try {
      const result = await theaterApi.allShows(theater.id)
      setShows(Array.isArray(result) ? result : [])
    } catch (err) {
      if (isEmptyResult(err)) setShows([])
      else if (!quiet) setError(apiError(err))
    }
  }, [theater?.id])

  useEffect(() => {
    if (!theater?.id) { setLoading(false); return undefined }
    let active = true
    setLoading(true)
    Promise.allSettled([
      theaterApi.findTheater(theater.id),
      theaterApi.adminMovies(),
      theaterApi.allShows(theater.id),
    ]).then(([theaterResult, movieResult, showResult]) => {
      if (!active) return
      if (theaterResult.status === 'fulfilled' && theaterResult.value?.id) {
        setTheater(theaterResult.value)
        setProfileForm(Object.fromEntries(profileFields.map(([key]) => [key, theaterResult.value[key] ?? ''])))
        saveTheaterSession(theaterResult.value)
      } else if (theaterResult.status === 'rejected') setError(apiError(theaterResult.reason))
      if (movieResult.status === 'fulfilled') setMovies(Array.isArray(movieResult.value) ? movieResult.value : [])
      else setError(apiError(movieResult.reason))
      if (showResult.status === 'fulfilled') setShows(Array.isArray(showResult.value) ? showResult.value : [])
      else if (isEmptyResult(showResult.reason)) setShows([])
      else setError(apiError(showResult.reason))
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [theater?.id])

  const visibleMovies = useMemo(() => movies, [movies])

  async function searchMovies(event) {
    event.preventDefault()
    setError('')
    try {
      if (!movieSearch.trim()) return await refreshMovies()
      const result = await theaterApi.searchAdminMovies(movieSearch.trim())
      setMovies(Array.isArray(result) ? result : [])
    } catch (err) { setError(apiError(err)) }
  }

  async function findMovieById(event) {
    event.preventDefault()
    setError('')
    try {
      const result = await theaterApi.findAdminMovie(Number(movieId))
      setMovies(result ? [result] : [])
    } catch (err) { setError(apiError(err)) }
  }

  async function saveMovie(event) {
    event.preventDefault()
    setBusy(true); setError(''); setMessage('')
    try {
      const body = { ...movieForm, duration: Number(movieForm.duration) }
      if (editingMovie) await theaterApi.updateMovie({ id: editingMovie, ...body })
      else await theaterApi.createMovie(body)
      setMovieForm(emptyMovie); setEditingMovie(null); setMessage('Movie saved to the catalog.')
      await refreshMovies()
    } catch (err) { setError(apiError(err)) }
    finally { setBusy(false) }
  }

  async function deleteMovie(id) {
    if (!window.confirm(`Delete movie ${id} from the catalog?`)) return
    setError(''); setMessage('')
    try { await theaterApi.deleteMovie(id); setMessage('Movie removed from the catalog.'); await refreshMovies() }
    catch (err) { setError(apiError(err)) }
  }

  function selectMovie(value) {
    const movie = movies.find(item => String(item.id) === value)
    setShowForm(current => ({
      ...current,
      movieId: value,
      language: movie?.languages || movie?.language || current.language,
      duration: movie?.duration || current.duration,
      description: movie?.description || current.description,
    }))
  }

  async function createShow(event) {
    event.preventDefault()
    if (!theater?.id) return setError('A registered theater ID is required to create a show.')
    setBusy(true); setError(''); setMessage('')
    try {
      const selectedMovie = movies.find(movie => String(movie.id) === String(showForm.movieId))
      if (!selectedMovie) throw new Error('Select a movie returned by the Theater Service.')
      await theaterApi.createShow(theater.id, {
        title: selectedMovie.title,
        description: showForm.description,
        date: showForm.date,
        time: showForm.time,
        language: showForm.language,
        duration: Number(showForm.duration || selectedMovie.duration),
        screenno: Number(showForm.screenno),
        movieId: Number(showForm.movieId),
        price: Number(showForm.price),
        capacity: Number(showForm.capacity),
      })
      setShowForm(emptyShow); setMessage(`Show created for ${theater.name} (Theater ID ${theater.id}).`)
      await refreshShows(true)
    } catch (err) { setError(apiError(err)) }
    finally { setBusy(false) }
  }

  async function searchShows(event) {
    event.preventDefault()
    setError('')
    const value = showSearch.value.trim()
    try {
      let result
      if (showSearch.mode === 'all') result = await theaterApi.allShows(theater.id)
      else if (!value) throw new Error('Enter a value for the selected show filter.')
      else if (showSearch.mode === 'id') result = [await theaterApi.showDetails(theater.id, Number(value))]
      else if (showSearch.mode === 'title') result = await theaterApi.showsByTitle(theater.id, value)
      else if (showSearch.mode === 'date') result = await theaterApi.showsByDate(theater.id, value)
      else if (showSearch.mode === 'screen') result = await theaterApi.showsByScreen(theater.id, Number(value))
      setShows(Array.isArray(result) ? result : result ? [result] : [])
    } catch (err) {
      setShows([])
      setError(isEmptyResult(err) ? 'No shows matched that filter.' : apiError(err))
    }
  }

  function beginShowEdit(show) {
    setEditingShow(show.id)
    setShowEditForm({ date: show.date || '', time: String(show.time || '').slice(0, 5), screenno: show.screenno || '' })
  }

  async function saveShowEdit(event) {
    event.preventDefault(); setError(''); setMessage('')
    try {
      await theaterApi.updateShow(editingShow, { id: Number(editingShow), date: showEditForm.date, time: showEditForm.time, screenno: Number(showEditForm.screenno) })
      setEditingShow(null); setMessage(`Show ${editingShow} updated.`); await refreshShows(true)
    } catch (err) { setError(apiError(err)) }
  }

  async function toggleShowStatus(show) {
    const status = String(show.status || 'ACTIVE').toUpperCase() === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
    try { await theaterApi.updateShowStatus(show.id, status); setMessage(`Show ${show.id} is ${status.toLowerCase()}.`); await refreshShows(true) }
    catch (err) { setError(apiError(err)) }
  }

  async function deleteShow(show) {
    if (!window.confirm(`Delete show ${show.id} from ${theater.name}?`)) return
    try { await theaterApi.deleteShow(theater.id, show.id); setMessage(`Show ${show.id} deleted.`); await refreshShows(true) }
    catch (err) { setError(apiError(err)) }
  }

  async function loadSeats(show) {
    setSeatErrors(current => ({ ...current, [show.id]: '' }))
    try {
      const [layout, booked, locked, occupancy] = await Promise.all([
        theaterApi.seatLayout(show.id), theaterApi.bookedSeats(show.id), theaterApi.lockedSeats(show.id), theaterApi.showOccupancy(show.id),
      ])
      const bookedSet = new Set((booked || []).map(seat => String(seat.seatno).toUpperCase()))
      const lockedSet = new Set((locked || []).map(seat => String(seat).toUpperCase()))
      setSeatInfo(current => ({ ...current, [show.id]: {
        seats: (layout || []).map(seat => ({ ...seat, status: lockedSet.has(String(seat.seatno).toUpperCase()) ? 'LOCKED' : bookedSet.has(String(seat.seatno).toUpperCase()) ? 'BOOKED' : seat.status })),
        occupancy,
      } }))
    } catch (err) { setSeatErrors(current => ({ ...current, [show.id]: apiError(err) })) }
  }

  async function saveProfile(event) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('')
    try {
      const current = { ...theater, ...profileForm }
      const updated = await theaterApi.updateTheater(theater.id, {
        name: String(current.name || '').trim(), description: String(current.description || '').trim(), city: String(current.city || '').trim(),
        contactnumber: Number(current.contactnumber), mailid: String(current.mailid || '').trim(), totalscreens: Number(current.totalscreens),
      })
      const merged = { ...theater, ...updated, address: updated.address || theater.address }
      setTheater(merged); saveTheaterSession(merged); setMessage('Theater profile updated.')
    } catch (err) { setError(apiError(err)) }
    finally { setBusy(false) }
  }

  function logout() {
    clearTheaterSession()
    navigate('/cinema')
  }

  return <main className="page-main theater-workspace">
    {!theater?.id ? <section className="theater-no-context"><Building2 size={30}/><span className="eyebrow">THEATER PARTNER WORKSPACE</span><h1>Register your theater to begin.</h1><Link className="button button-red" to="/theater/register">Register theater</Link></section> : <>
      <div className="theater-workspace-head"><div><span className="eyebrow">THEATER PARTNER WORKSPACE</span><h1>{theater.name}</h1><p>{theater.city} · Theater ID {theater.id}</p></div><div className="workspace-profile"><span><strong>{theater.name}</strong><small>Theater ID: {theater.id}</small></span><button className="button button-quiet" type="button" onClick={logout}><LogOut size={15}/> Logout</button></div></div>
      <Notice>{error}</Notice><Notice type="success">{message}</Notice>
      <div className="theater-workspace-layout">
        <aside className="theater-sidebar"><span className="eyebrow">WORKSPACE</span><a href="#overview"><LayoutDashboard size={16}/> Overview</a><a href="#movies"><Film size={16}/> Movie management</a><a href="#shows"><Ticket size={16}/> Show management</a><a href="#profile"><Building2 size={16}/> Theater profile</a></aside>
        <div className="theater-workspace-content">
          {loading && <div className="loading-row">Loading theater details and catalog<span className="loader-dot"/></div>}
          <section id="overview" className="workspace-section"><div className="workspace-section-heading"><div><span className="eyebrow">OVERVIEW</span><h2>Workspace summary</h2></div><span className="workspace-id">ID {theater.id}</span></div>
            <div className="workspace-stat-grid"><article><span>THEATER</span><strong>{theater.name}</strong><small>{theater.city || 'City not listed'}</small></article><article><span>SCREENS</span><strong>{theater.totalscreens}</strong><small>Screen count from Theater entity</small></article><article><span>MOVIE CATALOG</span><strong>{movies.length}</strong><small>Movies returned by Theater Service</small></article><article><span>SHOWS</span><strong>{shows.length}</strong><small>Shows loaded for Theater ID {theater.id}</small></article></div>
            <div className="workspace-detail-grid"><div><span>CONTACT</span><strong>{theater.contactnumber}</strong><small>{theater.mailid}</small></div><div><span>ADDRESS</span><strong>{addressLabel(theater.address)}</strong><small>{theater.description}</small></div></div>
          </section>

          <section id="movies" className="workspace-section"><div className="workspace-section-heading"><div><span className="eyebrow">CATALOG MANAGEMENT</span><h2>Movies</h2></div><span className="workspace-count">{movies.length} titles</span></div>
            <form className="workspace-panel workspace-movie-form" onSubmit={saveMovie}><h3>{editingMovie ? `Edit movie #${editingMovie}` : 'Add a movie'}</h3><div className="workspace-form-grid">
              <label>Title<input required value={movieForm.title} onChange={e => setMovieForm({ ...movieForm, title: e.target.value })}/></label>
              <label>Cast<input required value={movieForm.moviecast} onChange={e => setMovieForm({ ...movieForm, moviecast: e.target.value })}/></label>
              <label>Language<input required value={movieForm.language} onChange={e => setMovieForm({ ...movieForm, language: e.target.value })}/></label>
              <label>Duration (minutes)<input required type="number" min="1" value={movieForm.duration} onChange={e => setMovieForm({ ...movieForm, duration: e.target.value })}/></label>
              <label className="span-all">Description<textarea required rows="2" value={movieForm.description} onChange={e => setMovieForm({ ...movieForm, description: e.target.value })}/></label>
            </div><div className="workspace-actions"><button className="button button-red" disabled={busy}>{editingMovie ? 'Save movie' : <><Plus size={15}/> Add movie</>}</button>{editingMovie && <button type="button" className="button button-quiet" onClick={() => { setEditingMovie(null); setMovieForm(emptyMovie) }}>Cancel</button>}</div></form>
            <div className="workspace-panel"><div className="workspace-toolbar"><form onSubmit={searchMovies}><label><Search size={14}/><input aria-label="Search movies by title" placeholder="Search title" value={movieSearch} onChange={e => setMovieSearch(e.target.value)}/></label><button className="button button-quiet">Search</button><button type="button" className="button button-quiet" onClick={refreshMovies}>All movies</button></form><form onSubmit={findMovieById}><label>Movie ID<input required type="number" min="1" value={movieId} onChange={e => setMovieId(e.target.value)}/></label><button className="button button-quiet">Find ID</button></form></div>
              {loading ? <div className="loading-row">Loading movies<span className="loader-dot"/></div> : visibleMovies.length ? <div className="workspace-table-scroll"><table className="workspace-table"><thead><tr><th>ID</th><th>Movie</th><th>Language</th><th>Duration</th><th>Actions</th></tr></thead><tbody>{visibleMovies.map(movie => <tr key={movie.id}><td>{movie.id}</td><td><strong>{movie.title}</strong><small>{movie.description}</small></td><td>{movie.languages || movie.language}</td><td>{movie.duration} min</td><td className="workspace-row-actions"><button type="button" aria-label={`Edit ${movie.title}`} onClick={() => { setEditingMovie(movie.id); setMovieForm({ title: movie.title || '', description: movie.description || '', moviecast: movie.moviecast || '', duration: movie.duration || '', language: movie.languages || movie.language || '' }); document.getElementById('movies')?.scrollIntoView({ behavior: 'smooth' }) }}><Pencil size={14}/></button><button type="button" aria-label={`Delete ${movie.title}`} onClick={() => deleteMovie(movie.id)}><Trash2 size={14}/></button></td></tr>)}</tbody></table></div> : <div className="workspace-empty"><Film size={18}/>No movies returned for this view.</div>}
            </div>
          </section>

          <section id="shows" className="workspace-section"><div className="workspace-section-heading"><div><span className="eyebrow">SCREENING MANAGEMENT</span><h2>Shows and seats</h2></div><span className="workspace-id">THEATER {theater.id}</span></div>
            <form className="workspace-panel" onSubmit={createShow}><h3>Create a show</h3><p className="workspace-muted">The show is associated with Theater ID {theater.id}. Seats are created by the existing Theater Service from the capacity value.</p>
              <div className="workspace-form-grid">
                <label className="span-all">Movie from catalog<select required value={showForm.movieId} onChange={e => selectMovie(e.target.value)}><option value="">Choose movie</option>{movies.map(movie => <option key={movie.id} value={movie.id}>{movie.title} · #{movie.id}</option>)}</select></label>
                <label>Date<input required type="date" value={showForm.date} onChange={e => setShowForm({ ...showForm, date: e.target.value })}/></label>
                <label>Time<input required type="time" value={showForm.time} onChange={e => setShowForm({ ...showForm, time: e.target.value })}/></label>
                <label>Language<input required value={showForm.language} onChange={e => setShowForm({ ...showForm, language: e.target.value })}/></label>
                <label>Duration (minutes)<input required type="number" min="1" value={showForm.duration} onChange={e => setShowForm({ ...showForm, duration: e.target.value })}/></label>
                <label>Screen number<input required type="number" min="1" max={theater.totalscreens} value={showForm.screenno} onChange={e => setShowForm({ ...showForm, screenno: e.target.value })}/><small>Registered screens: 1–{theater.totalscreens}</small></label>
                <label>Ticket price<input required type="number" min="1" step="0.01" value={showForm.price} onChange={e => setShowForm({ ...showForm, price: e.target.value })}/></label>
                <label>Seat capacity<input required type="number" min="1" value={showForm.capacity} onChange={e => setShowForm({ ...showForm, capacity: e.target.value })}/></label>
                <label className="span-all">Show description<textarea required rows="2" value={showForm.description} onChange={e => setShowForm({ ...showForm, description: e.target.value })}/></label>
              </div><button className="button button-red" disabled={busy || !movies.length}><Plus size={15}/> Create show</button>
            </form>
            <div className="workspace-panel"><div className="workspace-toolbar"><form onSubmit={searchShows}><select aria-label="Show filter" value={showSearch.mode} onChange={e => setShowSearch({ ...showSearch, mode: e.target.value, value: '' })}><option value="all">All shows</option><option value="id">Show ID</option><option value="title">Movie title</option><option value="date">Date</option><option value="screen">Screen</option></select>{showSearch.mode !== 'all' && <input required aria-label="Show filter value" type={showSearch.mode === 'date' ? 'date' : showSearch.mode === 'screen' || showSearch.mode === 'id' ? 'number' : 'search'} min={showSearch.mode === 'screen' || showSearch.mode === 'id' ? '1' : undefined} placeholder={`Search ${showSearch.mode}`} value={showSearch.value} onChange={e => setShowSearch({ ...showSearch, value: e.target.value })}/>}<button className="button button-quiet">Find shows</button></form><button type="button" className="button button-quiet" onClick={() => refreshShows()}>Refresh</button></div>
              {shows.length ? <div className="workspace-show-list">{shows.map(show => <article className="workspace-show" key={show.id}>
                <div className="workspace-show-heading"><div><span className="eyebrow">SHOW #{show.id}</span><h3>{show.title || show.movie?.title || 'Screening'}</h3><p>{show.date} · {show.time} · Screen {show.screenno} · {show.language}</p></div><span className={`workspace-status ${String(show.status || 'ACTIVE').toLowerCase()}`}>{show.status || 'ACTIVE'}</span></div>
                <div className="workspace-show-actions"><button type="button" className="button button-quiet" onClick={() => loadSeats(show)}>View seats</button><button type="button" className="button button-quiet" onClick={() => beginShowEdit(show)}>Edit time/screen</button><button type="button" className="button button-quiet" onClick={() => toggleShowStatus(show)}>Toggle status</button><button type="button" className="button button-quiet danger" onClick={() => deleteShow(show)}>Delete</button></div>
                {editingShow === show.id && <form className="workspace-edit-form" onSubmit={saveShowEdit}><label>Date<input required type="date" value={showEditForm.date} onChange={e => setShowEditForm({ ...showEditForm, date: e.target.value })}/></label><label>Time<input required type="time" value={showEditForm.time} onChange={e => setShowEditForm({ ...showEditForm, time: e.target.value })}/></label><label>Screen<input required type="number" min="1" max={theater.totalscreens} value={showEditForm.screenno} onChange={e => setShowEditForm({ ...showEditForm, screenno: e.target.value })}/></label><button className="button button-red">Save changes</button><button type="button" className="button button-quiet" onClick={() => setEditingShow(null)}>Cancel</button></form>}
                {seatErrors[show.id] && <Notice>{seatErrors[show.id]}</Notice>}
                {seatInfo[show.id] && <div className="workspace-seat-panel"><div className="workspace-seat-stats"><span>Total seats <b>{seatInfo[show.id].seats.length}</b></span><span>Booked <b>{seatInfo[show.id].occupancy?.bookedSeats ?? seatInfo[show.id].seats.filter(seat => seat.status === 'BOOKED').length}</b></span><span>Available <b>{seatInfo[show.id].occupancy?.availableSeats ?? '—'}</b></span><span>Locked <b>{seatInfo[show.id].seats.filter(seat => seat.status === 'LOCKED').length}</b></span><span>Occupancy <b>{seatInfo[show.id].occupancy?.occupancyPercentage ?? '—'}%</b></span></div><div className="workspace-seats">{seatInfo[show.id].seats.map(seat => <span className={`workspace-seat ${String(seat.status).toLowerCase()}`} key={seat.id || seat.seatno}>{seat.seatno} · {seat.category || '—'} · {seat.status}</span>)}</div><small>Seat layout and status are read-only; the Theater Service has no standalone seat edit API.</small></div>}
              </article>)}</div> : <div className="workspace-empty"><Ticket size={18}/>No shows in this view for Theater ID {theater.id}.</div>}
            </div>
          </section>

          <section id="profile" className="workspace-section"><div className="workspace-section-heading"><div><span className="eyebrow">THEATER DETAILS</span><h2>Profile</h2></div></div>
            <form className="workspace-panel" onSubmit={saveProfile}><div className="workspace-form-grid">{profileFields.map(([key, label]) => <label key={key}>{label}<input required type={key === 'mailid' ? 'email' : key === 'contactnumber' || key === 'totalscreens' ? 'number' : 'text'} min={key === 'totalscreens' ? 1 : undefined} value={profileForm[key] ?? theater[key] ?? ''} onChange={e => setProfileForm({ ...profileForm, [key]: e.target.value })}/></label>)}<div className="workspace-readonly-address"><span>REGISTERED ADDRESS</span><strong>{addressLabel(theater.address)}</strong><small>Address edits are not supported by the current UpdateTheaterDto.</small></div></div><button className="button button-red" disabled={busy}>Save profile</button></form>
          </section>
          <div className="workspace-api-note"><Clapperboard size={15}/> Movie records use the existing catalog endpoints. They are global catalog operations in the current API, not scoped to one theater.</div>
        </div>
      </div>
    </>}
  </main>
}
