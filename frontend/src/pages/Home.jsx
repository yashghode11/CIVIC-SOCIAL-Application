
import { Link } from "react-router-dom";
import "./Home.css";

function Home() {
    return (
        <main className="home">
            <nav className="navbar">
                <Link to="/" className="brand">
                    Civic<span>Social</span>
                </Link>

                <div className="nav-links">
                    <Link to="/login" className="login-link">
                        Login
                    </Link>
                    <Link to="/register" className="start-button">
                        Get Started
                    </Link>
                </div>
            </nav>

            <section className="hero">
                <div className="hero-content">
                    <p className="eyebrow">
                        REPORT. CONNECT. RESOLVE.
                    </p>

                    <h1>
                        Better cities
                        <br />
                        start with <span>you.</span>
                    </h1>

                    <p className="hero-description">
                        See a problem in your neighborhood?
                        Report it, track its progress, and help
                        make your community a better place to live.
                    </p>

                    <div className="hero-actions">
                        <Link to="/register" className="primary-button">
                            Report an Issue <span>→</span>
                        </Link>
                        <Link to="/login" className="secondary-button">
                            Track a Complaint
                        </Link>
                    </div>

                    <p className="hero-note">
                        Your voice matters. Your community matters.
                    </p>
                </div>
            </section>
        </main>
    );
}

export default Home;
