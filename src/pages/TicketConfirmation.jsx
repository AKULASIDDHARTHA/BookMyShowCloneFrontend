import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { ArrowLeft, Check, Printer, Ticket as TicketIcon } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { apiError, customerApi, theaterApi } from '../services/api'

function dateLabel(value) {
  if (!value) return 'Date unavailable'
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime()) ? String(value) : new Intl.DateTimeFormat(undefined, { dateStyle: 'full' }).format(date)
}

function timeLabel(value) {
  if (!value) return 'Time unavailable'
  const [hours, minutes] = String(value).split(':')
  if (hours == null || minutes == null) return value
  const date = new Date()
  date.setHours(Number(hours), Number(minutes), 0, 0)
  return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(date)
}

export default function TicketConfirmation() {
  const { ticketId } = useParams()
  const location = useLocation()
  const [cachedContext] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem('reeltime-ticket-context') || 'null') }
    catch { return null }
  })
  const cachedMatches = cachedContext?.ticket && (!ticketId || String(cachedContext.ticket.id) === String(ticketId))
  const [fetchedTicket, setFetchedTicket] = useState(null)
  const ticket = location.state?.ticket || fetchedTicket
  const pending = location.state?.pending || (cachedMatches ? cachedContext.pending : null)
  const customer = location.state?.customer || (cachedMatches ? cachedContext.customer : null)
  const [loadedShow, setLoadedShow] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(!location.state?.ticket && Boolean(ticketId))

  useEffect(() => {
    if (!ticketId || location.state?.ticket) return undefined
    let active = true
    customerApi.ticket(ticketId)
      .then(result => { if (active) setFetchedTicket(result) })
      .catch(err => { if (active) setError(apiError(err)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [ticketId, location.state, cachedMatches])

  useEffect(() => {
    if (!ticket?.showId || pending?.show) return undefined
    let active = true
    theaterApi.showById(ticket.showId).then(show => {
      if (active) setLoadedShow(show)
    }).catch(() => {})
    return () => { active = false }
  }, [ticket?.showId, pending?.show])

  const show = pending?.show || loadedShow || {}
  const movie = show.movie || {}
  const theater = show.theater || {}
  const address = theater.address
  const locationText = typeof address === 'string' ? address : [address?.street, address?.area, address?.city, address?.state, address?.pincode].filter(Boolean).join(', ')
  const poster = movie.posterUrl || movie.poster || movie.imageUrl
  const seats = useMemo(() => String(ticket?.seatno || '').split(',').map(seat => seat.trim()).filter(Boolean), [ticket?.seatno])
  const confirmed = Boolean(ticket?.id && (ticket.paymentStatus === true || String(ticket.ticketStatus || '').toUpperCase() === 'CONFIRMED'))

  return <main className="page-main ticket-page">
    <div className="ticket-page-heading"><div><span className="eyebrow">YOUR DIGITAL TICKET</span><h1>{confirmed ? 'Booking confirmed.' : loading ? 'Loading ticket…' : 'Ticket details unavailable.'}</h1></div><Link to="/cinema" className="text-link no-print"><ArrowLeft size={15}/> Back to movies</Link></div>
    {error && <div className="notice" role="alert">{error}</div>}
    {loading ? <div className="loading-row">Retrieving your saved ticket<span className="loader-dot"/></div> : confirmed ? <>
      <section className="digital-ticket ticket-print-shell" aria-label="Digital movie ticket">
        <div className="ticket-main">
          <div className="ticket-confirmed-label"><span><Check size={14}/></span> BOOKING CONFIRMED</div>
          <div className="ticket-movie-heading">
            {poster && <img className="ticket-poster" src={poster} alt={`${ticket.moviename} poster`} />}
            <div><span className="eyebrow">{ticket.language || show.language || 'MOVIE'}</span><h2>{ticket.moviename}</h2><p>{theater.name || show.theaterName || 'Theater details unavailable'}</p>{locationText && <small>{locationText}</small>}</div>
          </div>
          <div className="ticket-facts">
            <div><span>DATE</span><strong>{dateLabel(ticket.date)}</strong></div>
            <div><span>SHOW TIME</span><strong>{timeLabel(ticket.showtime)}</strong></div>
            <div><span>SCREEN</span><strong>{ticket.screenno ? `Screen ${ticket.screenno}` : '—'}</strong></div>
            <div><span>SEATS</span><strong>{seats.join(', ') || '—'}</strong></div>
          </div>
          <div className="ticket-bottom-facts">
            <div><span>BOOKING ID</span><strong>#{ticket.id}</strong></div>
            <div><span>CUSTOMER ID</span><strong>{ticket.customerId || customer?.id || '—'}</strong></div>
            <div><span>BOOKED BY</span><strong>{ticket.username || customer?.name || 'Customer'}</strong></div>
            <div><span>BOOKING DATE</span><strong>{ticket.bookingDate ? new Date(ticket.bookingDate).toLocaleString() : '—'}</strong></div>
          </div>
          <div className="ticket-total"><span>PAYMENT {ticket.paymentStatus ? 'CONFIRMED' : 'PENDING'}</span><strong>₹{Number(ticket.totalamount || 0).toFixed(2)}</strong></div>
        </div>
        <aside className="ticket-qr-panel"><span className="eyebrow">PRESENT THIS AT THE CINEMA</span><div className="ticket-qr"><QRCodeSVG value={String(ticket.id)} size={180} level="M" includeMargin /></div><strong>Ticket #{ticket.id}</strong><small>Scan the code to identify this saved ticket.</small><span className="ticket-stub-edge" aria-hidden="true"/></aside>
      </section>
      <div className="ticket-actions no-print"><Link to={`/bookings?customerId=${ticket.customerId || customer?.id || ''}`} className="button button-red"><TicketIcon size={15}/> My bookings</Link><Link to="/cinema" className="button button-quiet">Back to home</Link><button type="button" className="button button-quiet" onClick={() => window.print()}><Printer size={15}/> Print ticket</button></div>
    </> : <div className="empty-card"><TicketIcon/><div><strong>No confirmed ticket to display</strong><p>{error || 'A ticket is shown only after the Customer Service returns a saved booking.'}</p></div></div>}
  </main>
}
