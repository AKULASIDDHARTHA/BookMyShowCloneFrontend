import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, CalendarDays, ChevronRight, Clapperboard, Film, Ticket } from 'lucide-react'
import MovieCard from '../components/MovieCard'
import MovieSection from '../components/MovieSection'
import PromoCarousel from '../components/PromoCarousel'
import { apiError, theaterApi } from '../services/api'

const categories = [['Recommended', '#recommended'], ['Now Showing', '#now-showing'], ['Upcoming Movies', '#upcoming']]

const uniqueMovies = movies => {
  const seen = new Set()
  return movies.filter(movie => {
    if (movie?.id == null) return false
    const id = String(movie.id)
    if (seen.has(id)) return false
    seen.add(id)
    return true
  })
}

export default function Home() {
  const registrationSuccess = useLocation().state?.registrationSuccess
  const [city, setCity] = useState(() => sessionStorage.getItem('reeltime-city') || 'Hyderabad')
  const [nowShowing, setNowShowing] = useState([])
  const [allMovies, setAllMovies] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [availabilityError, setAvailabilityError] = useState('')

  useEffect(() => {
    let active = true
    Promise.allSettled([theaterApi.movies(), theaterApi.availableMovies()])
      .then(([catalog, available]) => {
        if (!active) return
        if (catalog.status === 'fulfilled') setAllMovies(Array.isArray(catalog.value) ? catalog.value : [])
        else setError(apiError(catalog.reason))
        if (available.status === 'fulfilled') setNowShowing(Array.isArray(available.value) ? available.value : [])
        else setAvailabilityError(apiError(available.reason))
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    const syncCity = () => setCity(sessionStorage.getItem('reeltime-city') || 'Hyderabad')
    window.addEventListener('reeltime-city-change', syncCity)
    return () => window.removeEventListener('reeltime-city-change', syncCity)
  }, [])

  const catalog = useMemo(() => uniqueMovies(allMovies), [allMovies])
  const showing = useMemo(() => uniqueMovies(nowShowing), [nowShowing])
  const recommended = useMemo(() => {
    const showingIds = new Set(showing.map(movie => String(movie.id)))
    const notCurrentlyShowing = catalog.filter(movie => !showingIds.has(String(movie.id)))
    return [...notCurrentlyShowing, ...catalog.filter(movie => showingIds.has(String(movie.id)))].slice(0, 5)
  }, [catalog, showing])

  return <main className="home-page">
    <PromoCarousel />
    <nav className="category-bar" aria-label="Movie categories">
      <div className="category-inner">{categories.map(([label, href], i) => <a key={label} className={i === 0 ? 'category-active' : ''} href={href}>{label}{i === 2 && <span className="coming-tag">SOON</span>}</a>)}<span className="category-divider"/><Link to="/movies">All Movies <ChevronRight size={14}/></Link></div>
    </nav>
    <div className="home-content">
      {registrationSuccess && <div className="notice success" role="status">Customer registration completed. You can keep browsing movies.</div>}
      <div className="home-intro"><div><span className="home-eyebrow"><Clapperboard size={14}/> YOUR CINEMA, YOUR WAY</span><h1>Movies in <em>{city}</em></h1><p>Find a film. Pick your seats. Make a night of it.</p></div><Link to="/movies" className="browse-all">Browse all movies <ArrowRight size={16}/></Link></div>
      <section className="movie-section recommended-section" id="recommended">
        <div className="movie-section-heading"><div><span className="section-eyebrow">PICKED FROM THE CATALOG</span><h2>Recommended Movies</h2></div><Link to="/movies" className="section-more">See all <ArrowRight size={15}/></Link></div>
        {error && <div className="notice">{error}</div>}
        {loading ? <div className="movie-loading">Loading movies<span className="loader-dot"/></div> : recommended.length ? <div className="recommended-row">{recommended.map((movie, index) => <MovieCard key={movie.id} movie={movie} index={index} label="RECOMMENDED"/>)}</div> : <div className="movie-empty">{error ? 'The movie catalog could not be loaded.' : 'The catalog has no movies to recommend yet.'}</div>}
      </section>
      <MovieSection id="now-showing" eyebrow="NOW SHOWING" title="Movies you can book" movies={showing} loading={loading} error={availabilityError} emptyMessage={availabilityError ? 'Currently available movies could not be loaded.' : 'No currently available movies were returned by the Theater Service.'}/>
      <section className="upcoming-section" id="upcoming"><div className="upcoming-heading"><span className="section-eyebrow"><CalendarDays size={14}/> COMING SOON</span><h2>Upcoming movies</h2><p>Keep an eye out for the next big-screen night.</p></div><div className="upcoming-empty"><span className="upcoming-icon"><Film size={21}/></span><div><strong>Release dates aren’t available yet</strong><p>The current movie API has no release-date or upcoming status field, so this section will fill in when the backend provides that information.</p></div><Link to="/movies" aria-label="Browse movies"><ArrowRight size={17}/></Link></div></section>
      <MovieSection id="all-movies" eyebrow="THE FULL CATALOG" title="All movies" movies={catalog} loading={loading} error={error} label="IN THE CATALOG" emptyMessage={error ? 'The movie catalog could not be loaded.' : 'No movies are currently listed in the catalog.'}/>
      <div className="home-booking-note"><span><Ticket size={16}/> READY WHEN YOU ARE</span><Link to="/movies">Find your next movie <ArrowRight size={14}/></Link></div>
    </div>
  </main>
}
