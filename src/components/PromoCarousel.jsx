import { useEffect, useState } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react'
import cinemaRedSeats from '../assets/promo/cinema-red-seats.jpg'
import cinemaProjector from '../assets/promo/cinema-projector.jpg'
import cinemaBlueBeam from '../assets/promo/cinema-blue-beam.jpg'
import cinemaCurtain from '../assets/promo/cinema-curtain.jpg'

const slides = [
  { image: cinemaRedSeats, alt: 'Rows of cinema seats', eyebrow: 'THE BIG SCREEN IS CALLING', title: 'Make room for a little movie magic.', copy: 'Find what’s playing and plan your next night out.', action: 'See now showing', href: '#now-showing' },
  { image: cinemaProjector, alt: 'A projector ready for showtime', eyebrow: 'YOUR NEXT STORY STARTS HERE', title: 'Pick a film. Set the scene.', copy: 'Explore the movies in the catalog.', action: 'Browse movies', href: '#all-movies' },
  { image: cinemaBlueBeam, alt: 'A beam of light across an empty theater', eyebrow: 'TONIGHT LOOKS BETTER ON THE BIG SCREEN', title: 'Turn an ordinary night into a movie night.', copy: 'Find a movie and get your seats.', action: 'Explore movies', href: '#recommended' },
  { image: cinemaCurtain, alt: 'Red theater seats beneath stage lights', eyebrow: 'A NIGHT OUT, MADE SIMPLE', title: 'Your seat is waiting.', copy: 'Discover what you can book today.', action: 'Find a show', href: '#now-showing' },
]

export default function PromoCarousel() {
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (paused) return undefined
    const timer = window.setInterval(() => setActive(index => (index + 1) % slides.length), 5500)
    return () => window.clearInterval(timer)
  }, [paused])

  const move = (step) => setActive(index => (index + step + slides.length) % slides.length)

  return <section className="promo-carousel" aria-label="Movie promotions" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocusCapture={() => setPaused(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false) }}>
    <div className="promo-track" style={{ transform: `translateX(-${active * 100}%)` }} aria-live="polite">
      {slides.map((slide, index) => <article className="promo-slide" key={slide.image} aria-hidden={active !== index} inert={active !== index}>
        <img src={slide.image} alt={slide.alt} onError={event => { event.currentTarget.style.visibility = 'hidden' }}/>
        <div className="promo-shade"/>
        <div className="promo-copy"><span>{slide.eyebrow}</span><h2>{slide.title}</h2><p>{slide.copy}</p><a href={slide.href}>{slide.action}<ArrowRight size={14}/></a></div>
      </article>)}
    </div>
    <button className="promo-arrow promo-prev" type="button" onClick={() => move(-1)} aria-label="Previous promotion"><ChevronLeft size={22}/></button>
    <button className="promo-arrow promo-next" type="button" onClick={() => move(1)} aria-label="Next promotion"><ChevronRight size={22}/></button>
    <div className="promo-dots" aria-label="Choose promotion">{slides.map((slide, index) => <button key={slide.image} type="button" aria-label={`Show promotion ${index + 1}`} aria-current={active === index ? 'true' : undefined} onClick={() => setActive(index)}/>)}</div>
  </section>
}
