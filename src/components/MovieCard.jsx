import { ArrowUpRight, Clock3 } from 'lucide-react'
import { Link } from 'react-router-dom'

const posterStyles=['poster-one','poster-two','poster-three','poster-four','poster-five','poster-six']

export default function MovieCard({ movie, index = 0, label = 'NOW SHOWING' }) {
  const title=movie.title||'Untitled film'
  const language=movie.languages||movie.language||''
  const poster=movie.posterUrl||movie.poster||movie.imageUrl||movie.bannerUrl||''
  const genres=Array.isArray(movie.genres)?movie.genres.join(', '):movie.genre||''
  const rating=movie.rating??movie.averageRating
  return <Link className="movie-card" to={`/movies/${movie.id}`} aria-label={`View ${title} and available shows`}>
    <div className={`poster-art ${posterStyles[index%posterStyles.length]}${poster?' has-poster':''}`}>
      {poster&&<img className="poster-image" src={poster} alt={`${title} poster`} onError={event=>{event.currentTarget.style.display='none'}}/>}
      <span className="poster-ribbon">{label}</span>
      <span className="poster-watermark">BMS</span>
      <div className="poster-art-copy"><span>{language||'MOVIE'}</span><strong>{title}</strong>{movie.moviecast&&<small>{movie.moviecast}</small>}</div>
      <span className="poster-open"><ArrowUpRight size={18}/></span>
    </div>
    <div className="movie-meta"><div className="movie-meta-title"><h3>{title}</h3><p>{[language||'Language not listed',genres,rating!=null?`★ ${rating}`:''].filter(Boolean).join(' · ')}</p></div><span className="movie-length"><Clock3 size={13}/>{movie.duration?`${movie.duration} min`:'Film'}</span></div>
    <span className="movie-book-link">Book tickets <ArrowUpRight size={13}/></span>
  </Link>
}
