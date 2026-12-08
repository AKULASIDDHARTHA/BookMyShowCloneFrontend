import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Building2, Clapperboard, Film, LogOut, Moon, Search, Shield, Sun, Ticket, UserRound, UsersRound, X } from 'lucide-react'
import LocationSelector from './LocationSelector'
import { useTheme } from '../context/useTheme'
import { clearCustomerSession, clearTheaterSession, getCustomerSession, getTheaterSession } from '../services/accountSession'

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [customer, setCustomer] = useState(getCustomerSession)
  const [theater, setTheater] = useState(getTheaterSession)
  const menuRef = useRef(null)
  const searchInputRef = useRef(null)
  const navigate = useNavigate()
  const location = useLocation()
  const { theme, toggleTheme } = useTheme()
  const theaterWorkspace = location.pathname.startsWith('/theater/dashboard')
  const activeTheater = theaterWorkspace ? theater : customer ? null : theater
  const activeCustomer = theaterWorkspace ? null : customer

  useEffect(() => {
    function syncAccounts() {
      setCustomer(getCustomerSession())
      setTheater(getTheaterSession())
    }
    window.addEventListener('reeltime-session-change', syncAccounts)
    return () => window.removeEventListener('reeltime-session-change', syncAccounts)
  }, [])

  useEffect(() => {
    if (!menuOpen) return undefined
    function dismiss(event) {
      if (event.type === 'keydown' && event.key === 'Escape') setMenuOpen(false)
      if (event.type === 'pointerdown' && !menuRef.current?.contains(event.target)) setMenuOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('keydown', dismiss)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('keydown', dismiss)
    }
  }, [menuOpen])

  useEffect(() => {
    if (mobileSearchOpen) searchInputRef.current?.focus()
  }, [mobileSearchOpen])

  function submitSearch(event) {
    event.preventDefault()
    navigate(`/movies?q=${encodeURIComponent(search.trim())}`)
    setMobileSearchOpen(false)
  }

  function logoutCustomer() {
    clearCustomerSession()
    setMenuOpen(false)
    navigate('/cinema')
  }

  function logoutTheater() {
    clearTheaterSession()
    setMenuOpen(false)
    navigate('/cinema')
  }

  return <header className="topbar"><div className="nav-wrap">
    <Link to="/cinema" className="bms-brand" aria-label="BookMyShow home"><span className="bms-mark"><Clapperboard size={17}/></span><span className="bms-wordmark">book<span>myshow</span></span></Link>
    <LocationSelector/>
    <form id="nav-search" className={`nav-search${mobileSearchOpen ? ' is-mobile-open' : ''}`} role="search" onSubmit={submitSearch}><Search size={17}/><input ref={searchInputRef} aria-label="Search movies, cinemas and events" placeholder="Search for movies, cinemas and events" value={search} onChange={e=>setSearch(e.target.value)}/>{search&&<button type="button" aria-label="Clear search" onClick={()=>setSearch('')}><X size={14}/></button>}</form>
    <div className="nav-actions">
      <button type="button" className="mobile-search-toggle" aria-label={mobileSearchOpen ? 'Close movie search' : 'Open movie search'} aria-controls="nav-search" aria-expanded={mobileSearchOpen} onClick={() => setMobileSearchOpen(current => !current)}><Search size={18}/></button>
      <div className="profile-menu" ref={menuRef}>
        <button type="button" className={`profile-trigger${activeCustomer || activeTheater ? ' has-account' : ''}`} aria-label="Open profile and account options" aria-haspopup="menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(current => !current)}>
          <UserRound size={18}/>
          {activeCustomer && <span><strong>{activeCustomer.name}</strong><small>Customer ID: {activeCustomer.id}</small></span>}
          {activeTheater && <span><strong>{activeTheater.name}</strong><small>Theater ID: {activeTheater.id}</small></span>}
        </button>
        <div className={`profile-dropdown${menuOpen ? ' is-open' : ''}`} role="menu" aria-label="Account options" aria-hidden={!menuOpen}>
          <div className="profile-dropdown-heading"><span className="eyebrow">{activeCustomer || activeTheater ? 'YOUR ACCOUNT' : 'SELECT ACCOUNT TYPE'}</span><strong>{activeCustomer?.name || activeTheater?.name || 'Welcome to BookMyShow'}</strong>
            {activeCustomer && <small>Customer ID: {activeCustomer.id}</small>}
            {activeTheater && <small>Theater ID: {activeTheater.id}</small>}
          </div>
          {activeCustomer && <>
            <Link className="profile-account-link" role="menuitem" to={`/bookings?customerId=${activeCustomer.id}&view=upcoming`} onClick={() => setMenuOpen(false)}><Ticket size={16}/> My bookings</Link>
            <Link className="profile-account-link" role="menuitem" to={`/bookings?customerId=${activeCustomer.id}&view=history`} onClick={() => setMenuOpen(false)}><Film size={16}/> Booking history</Link>
            <button className="profile-logout" role="menuitem" type="button" onClick={logoutCustomer}><LogOut size={15}/> Logout</button>
          </>}
          {activeTheater && <>
            <Link className="profile-account-link" role="menuitem" to="/theater/dashboard" onClick={() => setMenuOpen(false)}><Building2 size={16}/> Theater dashboard</Link>
            <Link className="profile-account-link" role="menuitem" to="/theater/dashboard#profile" onClick={() => setMenuOpen(false)}><Film size={16}/> Theater profile</Link>
            <button className="profile-logout" role="menuitem" type="button" onClick={logoutTheater}><LogOut size={15}/> Logout</button>
          </>}
          <div className="profile-role-list">
            <div className="profile-option"><span className="profile-option-icon"><UsersRound size={18}/></span><span className="profile-option-copy"><strong>Customer</strong><small>Registration and bookings</small></span><Link role="menuitem" to="/customer/register" onClick={() => setMenuOpen(false)}>Register <b>→</b></Link></div>
            <div className="profile-option"><span className="profile-option-icon"><Building2 size={18}/></span><span className="profile-option-copy"><strong>Theater Partner</strong><small>{theater ? `Current ID ${theater.id}` : 'Register or access a theater'}</small></span><span className="profile-option-actions"><Link role="menuitem" to="/theater/register" onClick={() => setMenuOpen(false)}>Register</Link><Link role="menuitem" to="/theater/login" onClick={() => setMenuOpen(false)}>Login</Link></span></div>
            <div className="profile-option"><span className="profile-option-icon"><Shield size={18}/></span><span className="profile-option-copy"><strong>Admin</strong><small>Same Theater Partner flow</small></span><span className="profile-option-actions"><Link role="menuitem" to="/theater/register" onClick={() => setMenuOpen(false)}>Register</Link><Link role="menuitem" to="/theater/login" onClick={() => setMenuOpen(false)}>Login</Link></span></div>
          </div>
        </div>
      </div>
      <button type="button" className="theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>{theme === 'dark' ? <Moon size={17}/> : <Sun size={17}/>}<span>{theme === 'dark' ? 'Dark' : 'Light'}</span></button>
    </div>
  </div></header>
}
