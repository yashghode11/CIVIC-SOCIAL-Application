import { Link } from "react-router-dom";
import logo from "../../assets/LOGO CS.webp";
import "../ui/ui.css";

export default function AuthLayout({ title, children }) {
  return (
    <div className="auth">
      <aside>
        <h2>Report a civic problem and follow it until it is resolved.</h2>
        <p>Citizens report, admins assign and field workers update progress.</p>
      </aside>
      <main>
        <div className="auth-card">
          <Link to="/"><img src={logo} alt="CivicSocial home" /></Link>
          <h1>{title}</h1>
          {children}
        </div>
      </main>
    </div>
  );
}
