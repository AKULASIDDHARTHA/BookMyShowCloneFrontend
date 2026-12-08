import { Link } from 'react-router-dom'
import { UserRound } from 'lucide-react'

export default function CustomerLogin() {
  return <main className="page-main auth-page"><section className="role-auth-card customer-auth"><span className="role-icon"><UserRound size={25}/></span><span className="eyebrow">CUSTOMER ACCOUNT</span><h1>Welcome to BookMyShow.</h1><div className="role-actions"><Link className="button button-red" to="/customer/register">Continue</Link><Link className="text-link" to="/">Back to movies</Link></div></section></main>
}
