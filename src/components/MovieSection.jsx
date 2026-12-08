import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import MovieCard from './MovieCard'

export default function MovieSection({ id, title, eyebrow, movies = [], loading = false, error = '', emptyMessage, index = 0, label = 'NOW SHOWING' }) {
  return <section className="movie-section" id={id}>
    <div className="movie-section-heading"><div><span className="section-eyebrow">{eyebrow}</span><h2>{title}</h2></div><Link to="/movies" className="section-more">See all <ArrowRight size={15}/></Link></div>
    {error && <div className="notice">{error}</div>}
    {loading ? <div className="movie-loading">Loading movies<span className="loader-dot"/></div> : movies.length ? <div className="movie-row">{movies.map((movie,i)=><MovieCard key={movie.id} movie={movie} index={index+i} label={label}/>)}</div> : <div className="movie-empty">{emptyMessage}</div>}
  </section>
}
