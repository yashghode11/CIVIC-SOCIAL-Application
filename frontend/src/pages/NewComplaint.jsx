
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import "./NewComplaint.css";

const MAX_IMAGES = 5;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
];

function NewComplaint() {
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        title: "",
        description: "",
        category: "",
        location: "",
    });

    const [selectedImages, setSelectedImages] = useState([]);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    // Generate temporary URLs for image previews
    const imagePreviews = useMemo(
        () =>
            selectedImages.map((file) => ({
                file,
                url: URL.createObjectURL(file),
            })),
        [selectedImages]
    );

    // Release temporary preview URLs when images change or component unmounts
    useEffect(() => {
        return () => {
            imagePreviews.forEach(({ url }) => URL.revokeObjectURL(url));
        };
    }, [imagePreviews]);

    const handleChange = (event) => {
        setFormData({
            ...formData,
            [event.target.name]: event.target.value,
        });
    };

    // Validate and add selected images
    const handleImageChange = (event) => {
        const files = Array.from(event.target.files || []);

        if (selectedImages.length + files.length > MAX_IMAGES) {
            setError("You can upload a maximum of 5 images.");
            event.target.value = "";
            return;
        }

        for (const file of files) {
            if (!ALLOWED_TYPES.includes(file.type)) {
                setError("Only JPG, PNG and WEBP images are allowed.");
                event.target.value = "";
                return;
            }

            if (file.size > MAX_FILE_SIZE) {
                setError("Each image must be 5 MB or smaller.");
                event.target.value = "";
                return;
            }
        }

        setError("");
        setSelectedImages((previousImages) => [
            ...previousImages,
            ...files,
        ]);

        // Allow selecting the same file again after removing it
        event.target.value = "";
    };

    // Remove an image before submitting the complaint
    const handleRemoveImage = (indexToRemove) => {
        setSelectedImages((previousImages) =>
            previousImages.filter((_, index) => index !== indexToRemove)
        );
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");
        setLoading(true);

        try {
            // FormData supports both text fields and image files
            const complaintData = new FormData();

            Object.entries(formData).forEach(([key, value]) => {
                complaintData.append(key, value);
            });

            // Backend Multer expects the field name "images"
            selectedImages.forEach((image) => {
                complaintData.append("images", image);
            });

            await api.post("/complaints/register", complaintData);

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

                    {/* Complaint image upload */}
                    <div className="image-upload-section">
                        <label htmlFor="complaint-images">
                            Upload Images
                        </label>

                        <p className="image-upload-hint">
                            Add photos of the civic issue (optional).
                            JPG, PNG or WEBP · Maximum 5 images · 5 MB each.
                        </p>

                        <input
                            id="complaint-images"
                            className="image-file-input"
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            multiple
                            onChange={handleImageChange}
                            disabled={loading}
                        />

                        {imagePreviews.length > 0 && (
                            <div className="image-preview-grid">
                                {imagePreviews.map(({ file, url }, index) => (
                                    <div
                                        className="image-preview-item"
                                        key={`${file.name}-${index}`}
                                    >
                                        <img
                                            src={url}
                                            alt={`Complaint preview ${index + 1}`}
                                        />

                                        <button
                                            type="button"
                                            className="remove-image-button"
                                            onClick={() => handleRemoveImage(index)}
                                            disabled={loading}
                                            aria-label={`Remove ${file.name}`}
                                        >
                                            ×
                                        </button>

                                        <span>{file.name}</span>
                                    </div>
                                ))}
                            </div>
                        )}

                        <p className="image-count">
                            {selectedImages.length} / {MAX_IMAGES} images selected
                        </p>
                    </div>

                    <button type="submit" disabled={loading}>
                        {loading ? "Submitting report..." : "Submit Report"}
                    </button>
                </form>
            </section>
        </main>
    );
}

export default NewComplaint;
