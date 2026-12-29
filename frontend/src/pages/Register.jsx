import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import AuthLayout from "../components/layout/AuthLayout";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post("/auth/register", form);
      navigate("/login", { state: { registered: true } });
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Create your account">
      <Alert>{error}</Alert>
      <form className="grid gap-4" onSubmit={submit}>
        <Input label="Full name" name="name" autoComplete="name" required value={form.name} onChange={change} />
        <Input label="Email" type="email" name="email" autoComplete="email" required value={form.email} onChange={change} />
        <Input label="Password" type="password" name="password" autoComplete="new-password" required minLength={8} hint="At least 8 characters" value={form.password} onChange={change} />
        <Button type="submit" disabled={loading}>{loading ? "Creating account" : "Create account"}</Button>
      </form>
      <p>Already registered? <Link to="/login">Log in</Link></p>
    </AuthLayout>
  );
}
