
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import "./NewComplaint.css";

function NewComplaint() {
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        title: "",
        description: "",
        category: "",
        location: "",
    });

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleChange = (event) => {
        setFormData({
            ...formData,
            [event.target.name]: event.target.value,
        });
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");
        setLoading(true);

        try {
            await api.post("/complaints/register", formData);
            navigate("/dashboard");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to submit your complaint. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="new-complaint-page">
            <header className="new-complaint-header">
                <Link to="/dashboard" className="new-complaint-brand">
                    Civic<span>Social</span>
                </Link>

                <Link to="/dashboard" className="back-link">
                    ← Back to Dashboard
                </Link>
            </header>

            <section className="new-complaint-card">
                <p className="form-eyebrow">CITIZEN REPORT</p>
                <h1>Report a civic issue</h1>
                <p className="form-description">
                    Tell us what needs attention in your community.
                    Provide accurate details so the issue can be reviewed.
                </p>

                {error && (
                    <p className="form-error" role="alert">
                        {error}
                    </p>
                )}

                <form onSubmit={handleSubmit}>
                    <label htmlFor="title">Issue title</label>
                    <input
                        id="title"
                        name="title"
                        type="text"
                        placeholder="e.g. Large pothole near the bus stop"
                        value={formData.title}
                        onChange={handleChange}
                        maxLength={120}
                        required
                    />

                    <label htmlFor="category">Category</label>
                    <select
                        id="category"
                        name="category"
                        value={formData.category}
                        onChange={handleChange}
                        required
                    >
                        <option value="">Select a category</option>
                        <option value="ROAD">Roads and potholes</option>
                        <option value="ELECTRICITY">Electricity</option>
                        <option value="GARBAGE">Garbage collection</option>
                        <option value="STREETLIGHT">Streetlights</option>
                        <option value="WATER">Water supply</option>
                        <option value="DRAINAGE">Drainage</option>
                        <option value="TRAFFIC">Traffic</option>
                        <option value="PUBLIC_PROPERTY">Public property</option>
                        <option value="ENVIRONMENT">Environment</option>
                        <option value="SANITATION">Sanitation</option>
                        <option value="OTHER">Other</option>
                    </select>

                    <label htmlFor="location">Issue location</label>
                    <input
                        id="location"
                        name="location"
                        type="text"
                        placeholder="Street, area, or nearby landmark"
                        value={formData.location}
                        onChange={handleChange}
                        required
                    />

                    <label htmlFor="description">Description</label>
                    <textarea
                        id="description"
                        name="description"
                        placeholder="Describe the issue and how it affects the community..."
                        value={formData.description}
                        onChange={handleChange}
                        rows={5}
                        maxLength={2000}
                        required
                    />

                    <button type="submit" disabled={loading}>
                        {loading ? "Submitting report..." : "Submit Report"}
                    </button>
                </form>
            </section>
        </main>
    );
}

export default NewComplaint;
