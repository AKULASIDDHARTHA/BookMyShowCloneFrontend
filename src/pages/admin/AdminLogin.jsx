import { Link } from 'react-router-dom'
import { CircleAlert, Shield } from 'lucide-react'

export default function AdminLogin(){return <main className="page-main auth-page"><section className="role-auth-card admin-auth"><span className="role-icon"><Shield size={25}/></span><span className="eyebrow">ADMIN ACCESS</span><h1>Admin sign in</h1><div className="auth-limitation"><CircleAlert size={18}/><p>Admin sign-in is unavailable because the backend provides no admin authentication or authorization endpoint. Admin management is disabled until the backend can verify an admin session.</p></div><div className="role-actions"><Link className="text-link" to="/">Back to home</Link></div></section></main>}
