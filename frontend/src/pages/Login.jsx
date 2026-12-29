import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "../services/api";
import { HOME_BY_ROLE } from "../services/roles";
import AuthLayout from "../components/layout/AuthLayout";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";

export default function Login() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { data } = await api.post("/auth/login", form);
      if (!data.user?.role) return setError("Login succeeded, but user details were not returned.");
      navigate(HOME_BY_ROLE[data.user.role] || "/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Log in">
      <Alert tone="success">{state?.registered && "Account created. Log in to continue."}</Alert>
      <Alert>{error}</Alert>
      <form className="grid gap-4" onSubmit={submit}>
        <Input label="Email" type="email" name="email" autoComplete="email" required value={form.email} onChange={change} />
        <Input label="Password" type="password" name="password" autoComplete="current-password" required value={form.password} onChange={change} />
        <Button type="submit" disabled={loading}>{loading ? "Logging in" : "Log in"}</Button>
      </form>
      <p>New here? <Link to="/register">Create an account</Link></p>
    </AuthLayout>
  );
}
