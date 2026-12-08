import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Building2 } from 'lucide-react'
import { apiError, theaterApi } from '../../services/api'
import { saveTheaterSession } from '../../services/accountSession'

export default function TheaterLogin() {
  const [theaterId, setTheaterId] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const theater = await theaterApi.findTheater(Number(theaterId))
      if (!theater?.id) throw new Error('The Theater Service did not return a theater for that ID.')
      saveTheaterSession(theater)
      navigate('/theater/dashboard', { state: { theater }, replace: true })
    } catch (err) {
      setError(apiError(err))
    } finally {
      setBusy(false)
    }
  }

  return <main className="page-main auth-page"><section className="role-auth-card theater-auth theater-id-login">
    <span className="role-icon"><Building2 size={25}/></span>
    <span className="eyebrow">THEATER PARTNER DEMO LOGIN</span>
    <h1>Welcome back.</h1>
    <p className="role-help">Enter the Theater ID returned when this theater was registered.</p>
    <form className="admin-form" onSubmit={submit}>
      <label>Theater ID<input required type="number" min="1" step="1" inputMode="numeric" value={theaterId} onChange={event => setTheaterId(event.target.value)} placeholder="Your existing Theater ID"/></label>
      {error && <div className="notice" role="alert">{error}</div>}
      <button className="button button-red" disabled={busy}>{busy ? 'Checking theater…' : 'Login to theater'} <ArrowRight size={15}/></button>
    </form>
    <div className="auth-switch">New theater? <Link to="/theater/register">Register Theater</Link> · <Link to="/cinema">Back to movies</Link></div>
  </section></main>
}
