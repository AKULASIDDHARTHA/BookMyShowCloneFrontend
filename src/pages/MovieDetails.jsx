import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Clock3, Film, MapPin } from 'lucide-react'
import { apiError, theaterApi } from '../services/api'

function Notice({ children }) {
  return children ? <div className="notice" role="status">{children}</div> : null
}

const EMPTY_SHOWS = Object.freeze([])

function localDate() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

function formatDate(dateValue) {
  const [year, month, day] = String(dateValue).split('-').map(Number)
  if (!year || !month || !day) return { day: '—', date: String(dateValue), month: '' }
  const date = new Date(year, month - 1, day)
  return {
    day: new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(date),
    date: String(day).padStart(2, '0'),
    month: new Intl.DateTimeFormat(undefined, { month: 'short' }).format(date),
  }
}

function formatTime(value) {
  const match = String(value || '').match(/^(\d{1,2}):(\d{2})/)
  if (!match) return value || 'Time unavailable'
  const date = new Date(2000, 0, 1, Number(match[1]), Number(match[2]))
  return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(date)
}

function dateOf(show) {
  return typeof show?.date === 'string' ? show.date.slice(0, 10) : ''
}

function theaterKey(theater) {
  return theater?.id ?? theater?.name ?? 'unknown-theater'
}

function groupByTheater(shows) {
  const groups = new Map()
  for (const show of shows) {
    const theater = show.theater || {}
    const key = theaterKey(theater)
    if (!groups.has(key)) groups.set(key, { theater, shows: [] })
    groups.get(key).shows.push(show)
  }
  return [...groups.values()].sort((a, b) =>
    String(a.theater.name || '').localeCompare(String(b.theater.name || ''), undefined, { sensitivity: 'base' }),
  )
}

function showIsUnavailable(show) {
  return Boolean(show.status) && !['ACTIVE', 'AVAILABLE', 'RUNNING'].includes(String(show.status).toUpperCase())
}

export default function MovieDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [movieState, setMovieState] = useState({ id: '', movie: null, error: '' })
  const [showState, setShowState] = useState({ movieId: '', shows: [], error: '' })
  const [selectedDate, setSelectedDate] = useState('')
  const movieLoading = movieState.id !== id
  const movie = movieLoading ? null : movieState.movie
  const showsLoading = Boolean(movie) && showState.movieId !== String(movie.id)
  const allShows = showState.movieId === String(movie?.id) ? showState.shows : EMPTY_SHOWS
  const showError = showState.movieId === String(movie?.id) ? showState.error : ''

  const availableDates = useMemo(() => [...new Set(allShows.map(dateOf).filter(Boolean))].sort(), [allShows])
  const selectedDateShows = useMemo(
    () => allShows.filter(show => dateOf(show) === selectedDate),
    [allShows, selectedDate],
  )
  const theaterGroups = useMemo(() => groupByTheater(selectedDateShows), [selectedDateShows])

  useEffect(() => {
    let active = true
    theaterApi.movies()
      .then(movies => {
        if (active) setMovieState({ id, movie: movies.find(item => String(item.id) === id) || null, error: '' })
      })
      .catch(error => {
        if (active) setMovieState({ id, movie: null, error: apiError(error) })
      })
    return () => { active = false }
  }, [id])

  useEffect(() => {
    if (!movie) return undefined
    let active = true
    const movieId = String(movie.id)
    theaterApi.showsForMovie(movie.id)
      .then(shows => {
        if (!active) return
        const actualShows = Array.isArray(shows) ? shows : []
        const dates = [...new Set(actualShows.map(dateOf).filter(Boolean))].sort()
        setShowState({ movieId, shows: actualShows, error: '' })
        setSelectedDate(dates.find(date => date >= localDate()) || dates[0] || '')
      })
      .catch(error => {
        if (active) setShowState({ movieId, shows: [], error: apiError(error) })
      })
    return () => { active = false }
  }, [movie])

  if (movieLoading) {
    return <main className="page-main"><div className="loading-row">Opening film details<span className="loader-dot" /></div></main>
  }

  if (!movie) {
    return <main className="page-main"><Notice>{movieState.error || 'This film is not in the current catalog.'}</Notice><Link className="text-link" to="/movies">← Back to films</Link></main>
  }

  const posterUrl = movie.posterUrl || movie.poster || movie.imageUrl

  return <main className="page-main details-page">
    <Link to="/movies" className="back-link">← ALL FILMS</Link>
    <section className="selected-movie-card">
      <div className="selected-movie-poster">
        {posterUrl ? <img src={posterUrl} alt={`${movie.title} poster`} /> : <div className="selected-poster-fallback"><Film size={28} /><span>{movie.languages || movie.language || 'MOVIE'}</span><strong>{movie.title}</strong></div>}
      </div>
      <div className="selected-movie-info">
        <span className="eyebrow">NOW SHOWING</span>
        <h1>{movie.title}</h1>
        <p>{movie.description || 'Movie description is not available.'}</p>
        <div className="details-facts">
          <span><Clock3 size={15} />{movie.duration ? `${movie.duration} minutes` : 'Duration not listed'}</span>
          <span><Film size={15} />{movie.languages || movie.language || 'Language not listed'}</span>
          {movie.genre && <span>{movie.genre}</span>}
        </div>
        {movie.moviecast && <div className="cast-line"><span>CAST</span><p>{movie.moviecast}</p></div>}
      </div>
    </section>

    <section className="show-picker" aria-labelledby="show-picker-title">
      <div className="show-picker-heading">
        <div><span className="eyebrow">BOOK TICKETS</span><h2 id="show-picker-title">Choose a date and cinema</h2></div>
        {availableDates.length > 0 && <span className="show-count">{selectedDateShows.length} {selectedDateShows.length === 1 ? 'show' : 'shows'}</span>}
      </div>

      {showsLoading ? <div className="show-loading">Finding cinemas and showtimes<span className="loader-dot" /></div>
        : showError ? <Notice>{showError}</Notice>
          : allShows.length === 0 ? <div className="show-empty">No shows are currently listed for this movie.</div>
            : <>
              <div className="show-date-strip" aria-label="Available show dates">
                {availableDates.map(date => {
                  const parts = formatDate(date)
                  return <button key={date} type="button" className={`show-date-chip ${selectedDate === date ? 'active' : ''}`} aria-pressed={selectedDate === date} onClick={() => setSelectedDate(date)}>
                    <span>{parts.day}</span><strong>{parts.date}</strong><span>{parts.month}</span>
                  </button>
                })}
              </div>

              {theaterGroups.length === 0 ? <div className="show-empty">No shows are listed for this date.</div>
                : <div className="theater-show-list">
                  {theaterGroups.map(({ theater, shows }) => {
                    const location = [theater.address?.city || theater.city, theater.address?.street || theater.address?.area].filter(Boolean).join(' · ')
                    const orderedShows = [...shows].sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')))
                    return <article className="theater-show-card" key={theaterKey(theater)}>
                      <div className="theater-show-heading"><div className="theater-show-icon"><Film size={17} /></div><div><h3>{theater.name || 'Cinema'}</h3>{location && <p><MapPin size={12} />{location}</p>}{theater.description && <small>{theater.description}</small>}</div></div>
                      <div className="show-time-grid">
                        {orderedShows.map(show => {
                          const unavailable = showIsUnavailable(show)
                          const showLanguage = show.language || movie.languages || movie.language
                          return <button key={show.id} type="button" className="show-time-button" disabled={unavailable} onClick={() => navigate(`/shows/${show.id}/seats`, { state: { show, movie, theater } })} aria-label={`Select ${formatTime(show.time)} at ${theater.name || 'cinema'}, show ${show.id}`}>
                            <strong>{formatTime(show.time)}</strong>
                            <span>{[showLanguage, show.screenno != null ? `Screen ${show.screenno}` : null].filter(Boolean).join(' · ')}</span>
                            <small>{show.price != null ? `₹${show.price}` : 'Price unavailable'}</small>
                            {unavailable && <em>{show.status}</em>}
                          </button>
                        })}
                      </div>
                    </article>
                  })}
                </div>}
            </>}
    </section>
  </main>
}
