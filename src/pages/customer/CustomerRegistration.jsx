import { useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, Clapperboard } from 'lucide-react'
import { apiError, customerApi } from '../../services/api'
import { completeBooking, findBookingCustomer, saveBookingCustomer } from '../../services/booking'

function Notice({ children, type = 'error' }) {
  return children ? <div className={`notice ${type}`} role="status">{children}</div> : null
}

export default function CustomerRegistration() {
  const [params] = useSearchParams()
  const booking = params.get('booking') === '1'
  const location = useLocation()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', mail: '', phone: '', age: '', gender: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [registeredCustomer, setRegisteredCustomer] = useState(null)
  const [existingCustomerMode, setExistingCustomerMode] = useState(false)
  const [customerId, setCustomerId] = useState('')

  async function finishBooking(customer) {
    const pending = JSON.parse(sessionStorage.getItem('reeltime-pending') || '{}')
    const result = await completeBooking(customer, pending)
    sessionStorage.removeItem('reeltime-pending')
    navigate(`/ticket/${result.ticket.id}`, { state: result, replace: true })
  }

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')
    try {
      let customer = registeredCustomer
      if (existingCustomerMode) {
        customer = await findBookingCustomer(customerId)
      } else if (!customer) {
        customer = await customerApi.register({ ...form, mail: form.mail.trim(), phone: Number(form.phone), age: Number(form.age) })
        saveBookingCustomer(customer)
        setRegisteredCustomer(customer)
      }
      if (booking) await finishBooking(customer)
      else {
        setMessage(existingCustomerMode ? 'Customer ID verified. Returning to movies…' : 'Registration successful. Returning to movies…')
        navigate('/cinema', { replace: true, state: { registrationSuccess: !existingCustomerMode } })
      }
    } catch (err) {
      setError(apiError(err))
    } finally {
      setBusy(false)
    }
  }

  function toggleExistingCustomer() {
    setExistingCustomerMode(mode => !mode)
    setError('')
  }

  return <main className="page-main auth-page"><div className="auth-card">
    <aside className="auth-aside"><span className="eyebrow">WELCOME TO THE CLUB</span><div className="auth-symbol"><Clapperboard size={34}/></div><h2>Your next night<br/>out starts <em>here.</em></h2><p>Browse movies without an account. Register when you are ready to book.</p><span className="auth-note">CUSTOMER ACCOUNT · MOVIES ARE OPEN TO EVERYONE</span></aside>
    <form className="auth-form" onSubmit={submit}>
      <span className="eyebrow">{booking ? 'CONTINUE YOUR BOOKING' : 'CUSTOMER REGISTRATION'}</span>
      <h1>{existingCustomerMode ? 'Welcome back.' : booking ? 'Create your account.' : 'Join the club.'}</h1>
      <p>{existingCustomerMode ? 'Enter your existing Customer ID. The Customer Service will verify it before booking.' : 'Enter the customer details required by the existing registration API.'}</p>
      <Notice>{error}</Notice><Notice type="success">{message}</Notice>
      {existingCustomerMode ? <label>Customer ID<input required inputMode="numeric" pattern="[0-9]+" value={customerId} onChange={e => setCustomerId(e.target.value)} placeholder="ID from your customer account"/></label> : <>
        <label>Customer name<input required autoComplete="name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Your name" disabled={Boolean(registeredCustomer)}/></label>
        <label>Email address<input required type="email" autoComplete="email" value={form.mail} onChange={e => setForm({ ...form, mail: e.target.value })} placeholder="you@example.com" disabled={Boolean(registeredCustomer)}/></label>
        <div className="form-row"><label>Phone number<input required inputMode="numeric" minLength="10" maxLength="10" pattern="[6-9][0-9]{9}" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value.replace(/\D/g, '') })} placeholder="10-digit number" disabled={Boolean(registeredCustomer)}/></label><label>Age<input required type="number" min="10" max="70" value={form.age} onChange={e => setForm({ ...form, age: e.target.value })} placeholder="Age" disabled={Boolean(registeredCustomer)}/></label></div>
        <label>Gender<select required value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })} disabled={Boolean(registeredCustomer)}><option value="">Select an option</option><option>Female</option><option>Male</option><option>Other</option></select></label>
      </>}
      <button disabled={busy} className="button button-red auth-submit">{busy ? 'Please wait…' : existingCustomerMode ? booking ? 'Confirm booking' : 'Continue as customer' : registeredCustomer && booking ? 'Resume booking' : booking ? 'Create account & finish booking' : 'Create customer account'} <ArrowRight size={16}/></button>
      {!registeredCustomer && <button type="button" className="existing-customer-toggle" onClick={toggleExistingCustomer}>{existingCustomerMode ? 'Register a new customer account' : 'Already registered? Continue with Customer ID'}</button>}
      {booking && location.state?.from && <span className="form-footnote">Your selected show and seats will be submitted using the customer ID verified by the Customer Service.</span>}
      <div className="auth-switch"><Link to="/cinema">Back to movies</Link></div>
    </form>
  </div></main>
}
