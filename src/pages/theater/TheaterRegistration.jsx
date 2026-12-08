import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Building2 } from 'lucide-react'
import { apiError, theaterApi } from '../../services/api'
import { getTheaterSession, saveTheaterSession } from '../../services/accountSession'

function Notice({ children }) { return children ? <div className="notice" role="status">{children}</div> : null }

const initial = { name: '', description: '', city: '', contactnumber: '', mailid: '', totalscreens: '', street: '', area: '', state: '', pincode: '' }
const fields = [['name', 'Theater name', 'text'], ['description', 'Description', 'text'], ['city', 'City', 'text'], ['contactnumber', 'Contact number', 'tel'], ['mailid', 'Business email', 'email'], ['totalscreens', 'Total screens', 'number'], ['street', 'Street', 'text'], ['area', 'Area', 'text'], ['state', 'State', 'text'], ['pincode', 'PIN code', 'text']]

export default function TheaterRegistration() {
  const [form, setForm] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const currentTheater = getTheaterSession()

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const theater = await theaterApi.createTheater({
        name: form.name.trim(), description: form.description.trim(), city: form.city.trim(),
        contactnumber: Number(form.contactnumber), mailid: form.mailid.trim(), totalscreens: Number(form.totalscreens),
        address: { street: form.street.trim(), area: form.area.trim(), city: form.city.trim(), state: form.state.trim(), pincode: form.pincode.trim() },
      })
      if (!theater?.id) throw new Error('The Theater Service did not return the saved theater ID.')
      saveTheaterSession(theater)
      navigate('/theater/dashboard', { state: { theater }, replace: true })
    } catch (err) { setError(apiError(err)) }
    finally { setBusy(false) }
  }

  return <main className="page-main auth-page"><div className="auth-card theater-register-card">
    <aside className="auth-aside theater-aside"><span className="eyebrow">THEATER PARTNER</span><div className="auth-symbol"><Building2 size={34}/></div><h2>Bring your<br/>screens <em>to life.</em></h2><p>Register your theater with the Theater Service and manage its screenings.</p><span className="auth-note">THEATER ACCOUNT · BACKEND REGISTRATION REQUIRED</span></aside>
    <form className="auth-form theater-register-form" onSubmit={submit}>
      <span className="eyebrow">REGISTER YOUR THEATER</span><h1>Partner with us.</h1><p>Fields match the existing CreateTheaterDto and Address entity.</p>
      <Notice>{error}</Notice>
      <div className="theater-register-fields">{fields.map(([key, label, type]) => <label key={key}>{label}<input required type={type} min={key === 'totalscreens' ? 1 : undefined} minLength={key === 'contactnumber' ? 10 : undefined} maxLength={key === 'contactnumber' ? 10 : undefined} pattern={key === 'contactnumber' ? '[6-9][0-9]{9}' : undefined} autoComplete={key === 'mailid' ? 'email' : key === 'contactnumber' ? 'tel' : undefined} value={form[key]} onChange={event => setForm({ ...form, [key]: key === 'contactnumber' ? event.target.value.replace(/\D/g, '') : event.target.value })}/></label>)}</div>
      <button disabled={busy} className="button button-red auth-submit">{busy ? 'Registering theater…' : 'Create theater account'} <ArrowRight size={15}/></button>
      <div className="auth-switch">{currentTheater?.id ? <>Current theater ID {currentTheater.id}: <Link to="/theater/dashboard">Open its dashboard</Link></> : <Link to="/theater/login">Already registered? Continue with Theater ID</Link>}</div>
    </form>
  </div></main>
}
