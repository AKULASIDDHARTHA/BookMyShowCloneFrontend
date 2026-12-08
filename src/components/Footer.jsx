import { Link } from "react-router-dom";
export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div>
          <Link to="/" className="brand">
            <span className="brand-mark">R</span>
            <span>
              reel<span className="brand-red">time</span>
              <small>THE CINEMA CLUB</small>
            </span>
          </Link>
          <p>Good stories deserve a great seat.</p>
        </div>
        <div className="footer-links">
          <Link to="/movies">Discover films</Link>
          <Link to="/customer/register">Create account</Link>
          <Link to="/bookings">Your tickets</Link>
        </div>
        <span className="copyright">© 2026 Reeltime Cinema Club</span>
      </div>
    </footer>
  );
}
