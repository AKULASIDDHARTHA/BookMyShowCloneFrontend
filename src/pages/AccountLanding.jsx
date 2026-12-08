import { Link } from 'react-router-dom'
import { ArrowRight, Clapperboard, Film, ShieldCheck, Store } from 'lucide-react'

const options = [
  {
    label: 'Customer',
    description: 'Explore movies and shows, then register when you are ready to book.',
    icon: Film,
    action: 'Browse movies',
    to: '/cinema',
    secondary: 'Customer register',
    secondaryTo: '/customer/register',
  },
  {
    label: 'Theater partner',
    description: 'Register your theater and manage screenings for your audience.',
    icon: Store,
    action: 'Register theater',
    to: '/theater/register',
    secondary: 'Theater sign in',
    secondaryTo: '/theater/login',
  },
  {
    label: 'Admin',
    description: 'Use the same theater partner registration and workspace.',
    icon: ShieldCheck,
    action: 'Open theater partner flow',
    to: '/theater/register',
    secondary: 'Theater ID login',
    secondaryTo: '/theater/login',
  },
]

export default function AccountLanding() {
  return <main className="account-landing">
    <header className="landing-header">
      <Link to="/" className="bms-brand" aria-label="Choose account"><span className="bms-mark"><Clapperboard size={17}/></span><span className="bms-wordmark">book<span>myshow</span></span></Link>
      <span className="landing-caption">YOUR MOVIE NIGHT STARTS HERE</span>
    </header>
    <section className="landing-content">
      <span className="eyebrow">WELCOME TO BOOKMYSHOW</span>
      <h1>How would you like<br/>to <em>continue?</em></h1>
      <p className="landing-intro">Choose an account type to get started.</p>
      <div className="account-options">
        {options.map(({ label, description, icon: Icon, action, to, secondary, secondaryTo }) => <article className="account-option" key={label}>
          <span className="account-option-icon"><Icon size={23}/></span>
          <h2>{label}</h2>
          <p>{description}</p>
          <Link className="button button-red" to={to}>{action}<ArrowRight size={15}/></Link>
          {secondary && <Link className="account-secondary" to={secondaryTo}>{secondary}</Link>}
        </article>)}
      </div>
    </section>
    <footer className="landing-footer">A LITTLE MORE MAGIC ON THE BIG SCREEN</footer>
  </main>
}
