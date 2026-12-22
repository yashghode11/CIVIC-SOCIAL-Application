
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    MapContainer,
    TileLayer,
    Marker,
    useMap,
    useMapEvents
} from "react-leaflet";
import L from "leaflet";

import "leaflet/dist/leaflet.css";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

import api from "../services/api";
import "./NewComplaint.css";

const MAX_IMAGES = 5;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp"
];

const DEFAULT_CENTER = [18.5204, 73.8567];

const complaintMarkerIcon = L.icon({
    iconUrl: markerIcon,
    iconRetinaUrl: markerIcon2x,
    shadowUrl: markerShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});

function MapController({ coordinates }) {
    const map = useMap();

    useEffect(() => {
        if (!coordinates) return;

        map.flyTo(
            [coordinates.latitude, coordinates.longitude],
            17,
            { duration: 0.8 }
        );
    }, [coordinates, map]);

    return null;
}

function MapClickHandler({ onSelect }) {
    useMapEvents({
        click(event) {
            onSelect(
                event.latlng.lat,
                event.latlng.lng,
                "MAP_PIN"
            );
        }
    });

    return null;
}

function NewComplaint() {
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        title: "",
        description: "",
        category: "",
        locationDescription: ""
    });

    const [coordinates, setCoordinates] = useState(null);
    const [locationSource, setLocationSource] = useState(null);
    const [detectedAddress, setDetectedAddress] = useState("");
    const [accuracy, setAccuracy] = useState(null);

    const [searchAddress, setSearchAddress] = useState("");
    const [searchResults, setSearchResults] = useState([]);

    const [gpsLoading, setGpsLoading] = useState(false);
    const [searchLoading, setSearchLoading] = useState(false);
    const [addressLoading, setAddressLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const [selectedImages, setSelectedImages] = useState([]);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const geocodingRequestId = useRef(0);

    const imagePreviews = useMemo(
        () =>
            selectedImages.map((file) => ({
                file,
                url: URL.createObjectURL(file)
            })),
        [selectedImages]
    );

    useEffect(() => {
        return () => {
            imagePreviews.forEach(({ url }) => {
                URL.revokeObjectURL(url);
            });
        };
    }, [imagePreviews]);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    // Get an address for selected coordinates.
    const fetchAddress = async (latitude, longitude) => {
        const response = await api.get("/geocoding/reverse", {
            params: {
                lat: latitude,
                lng: longitude
            }
        });

        return response.data.location?.address || "";
    };

    // Common location selection function.
    const handleLocationSelect = async (
        latitude,
        longitude,
        source,
        selectedAddress = "",
        selectedAccuracy = null
    ) => {
        const requestId = ++geocodingRequestId.current;

        setCoordinates({
            latitude,
            longitude
        });

        setLocationSource(source);
        setAccuracy(selectedAccuracy);
        setDetectedAddress(selectedAddress);
        setSearchResults([]);
        setNotice("");
        setError("");

        if (selectedAddress) return;

        setAddressLoading(true);

        try {
            const address = await fetchAddress(
                latitude,
                longitude
            );

            if (requestId !== geocodingRequestId.current) return;

            setDetectedAddress(address);

        } catch (err) {
            if (requestId !== geocodingRequestId.current) return;

            console.error("Reverse geocoding error:", err);

            setNotice(
                "Address could not be detected. Your selected coordinates can still be saved."
            );

        } finally {
            if (requestId === geocodingRequestId.current) {
                setAddressLoading(false);
            }
        }
    };

    // Current browser location.
    const handleUseCurrentLocation = () => {
        if (!navigator.geolocation) {
            setError("Your browser does not support location detection.");
            return;
        }

        setGpsLoading(true);
        setError("");
        setNotice("");

        navigator.geolocation.getCurrentPosition(
            (position) => {
                const {
                    latitude,
                    longitude,
                    accuracy: gpsAccuracy
                } = position.coords;

                console.log("GPS diagnostic:", {
                    latitude,
                    longitude,
                    accuracy: gpsAccuracy,
                    accuracyInKm: (gpsAccuracy / 1000).toFixed(2)
                });

                setGpsLoading(false);

                // Do not reject an approximate location.
                // Display it with its accuracy so the citizen can adjust it.
                handleLocationSelect(
                    latitude,
                    longitude,
                    "GPS",
                    "",
                    gpsAccuracy
                );

                if (gpsAccuracy > 5000) {
                    setNotice(
                        `Your device reports an approximate location with an accuracy radius of ${(gpsAccuracy / 1000).toFixed(1)} km. Please move the marker to the actual complaint location.`
                    );
                } else if (gpsAccuracy > 500) {
                    setNotice(
                        `Location accuracy is approximately ${Math.round(gpsAccuracy)} metres. Please verify the marker.`
                    );
                }
            },
            (gpsError) => {
                setGpsLoading(false);

                const messages = {
                    1: "Location permission denied. Please allow location access in your browser.",
                    2: "Your device could not determine its location. Use search or select the map manually.",
                    3: "Location request timed out. Please try again."
                };

                setError(
                    messages[gpsError.code] ||
                    "Unable to detect your current location."
                );
            },
            {
                enableHighAccuracy: true,
                timeout: 20000,
                maximumAge: 0
            }
        );
    };

    // Search for an address or landmark.
    const handleSearchLocation = async (event) => {
        event.preventDefault();

        const query = searchAddress.trim();

        if (query.length < 3) {
            setError("Enter at least 3 characters to search.");
            return;
        }

        setSearchLoading(true);
        setError("");
        setNotice("");
        setSearchResults([]);

        try {
            const response = await api.get("/geocoding/search", {
                params: { q: query }
            });

            const results = response.data.results || [];

            if (results.length === 0) {
                setError("No matching locations found. Try another search.");
                return;
            }

            setSearchResults(results);

        } catch (err) {
            console.error("Location search error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to search for this location."
            );

        } finally {
            setSearchLoading(false);
        }
    };

    // Select a search result and move the map.
    const handleSearchResultSelect = (result) => {
        const latitude = Number(result.latitude);
        const longitude = Number(result.longitude);

        if (
            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude) ||
            latitude < -90 ||
            latitude > 90 ||
            longitude < -180 ||
            longitude > 180
        ) {
            setError("The selected search result has invalid coordinates.");
            return;
        }

        handleLocationSelect(
            latitude,
            longitude,
            "MAP_PIN",
            result.address
        );
    };

    // Update position after marker dragging.
    const handleMarkerDragEnd = (event) => {
        const position = event.target.getLatLng();

        handleLocationSelect(
            position.lat,
            position.lng,
            "MAP_PIN"
        );
    };

    // Image selection.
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

        setSelectedImages((previous) => [
            ...previous,
            ...files
        ]);

        event.target.value = "";
    };

    const handleRemoveImage = (index) => {
        setSelectedImages((previous) =>
            previous.filter((_, currentIndex) => currentIndex !== index)
        );
    };

    // Submit complaint using the existing backend API.
    const handleSubmit = async (event) => {
        event.preventDefault();

        setError("");
        setNotice("");

        if (!coordinates || !locationSource) {
            setError("Please select the complaint location on the map.");
            return;
        }

        if (addressLoading) {
            setError("Please wait for address detection to finish.");
            return;
        }

        if (!detectedAddress.trim()) {
            setError(
                "Please select a location with an address, or try selecting another point on the map."
            );
            return;
        }

        if (
            accuracy !== null &&
            accuracy > 5000 &&
            locationSource === "GPS"
        ) {
            setError(
                "Your GPS location is too inaccurate. Please manually select the correct location on the map before submitting."
            );
            return;
        }

        setSubmitting(true);

        try {
            const data = new FormData();

            data.append("title", formData.title.trim());
            data.append("description", formData.description.trim());
            data.append("category", formData.category);
            data.append("location", detectedAddress.trim());

            data.append(
                "locationDetails",
                JSON.stringify({
                    address: detectedAddress.trim(),
                    description: formData.locationDescription.trim(),
                    coordinates: {
                        type: "Point",
                        coordinates: [
                            coordinates.longitude,
                            coordinates.latitude
                        ]
                    },
                    source: locationSource
                })
            );

            selectedImages.forEach((image) => {
                data.append("images", image);
            });

            await api.post("/complaints/register", data);

            navigate("/dashboard");

        } catch (err) {
            console.error("Complaint submission error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to submit your complaint. Please try again."
            );

        } finally {
            setSubmitting(false);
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

                {notice && (
                    <p className="form-notice" role="status">
                        {notice}
                    </p>
                )}

                <form onSubmit={handleSubmit}>
                    <label htmlFor="title">Issue title</label>

                    <input
                        id="title"
                        name="title"
                        value={formData.title}
                        onChange={handleChange}
                        placeholder="e.g. Large pothole near the bus stop"
                        maxLength={120}
                        required
                        disabled={submitting}
                    />

                    <label htmlFor="category">Category</label>

                    <select
                        id="category"
                        name="category"
                        value={formData.category}
                        onChange={handleChange}
                        required
                        disabled={submitting}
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

                    <section className="location-section">
                        <label>Issue location</label>

                        <p className="location-hint">
                            Use your current location, search for an area,
                            or click directly on the map.
                        </p>

                        <button
                            type="button"
                            className="gps-location-button"
                            onClick={handleUseCurrentLocation}
                            disabled={gpsLoading || submitting}
                        >
                            {gpsLoading
                                ? "Detecting location..."
                                : "◎ Use my current location"}
                        </button>

                        {accuracy !== null && locationSource === "GPS" && (
                            <p className="location-hint">
                                Reported GPS accuracy: approximately{" "}
                                {accuracy >= 1000
                                    ? `${(accuracy / 1000).toFixed(2)} km`
                                    : `${Math.round(accuracy)} metres`}
                            </p>
                        )}

                        <div className="google-location-search">
                            <input
                                type="text"
                                value={searchAddress}
                                onChange={(event) =>
                                    setSearchAddress(event.target.value)
                                }
                                placeholder="Search area, address or landmark..."
                                disabled={submitting}
                            />

                            <button
                                type="button"
                                onClick={handleSearchLocation}
                                disabled={searchLoading || submitting}
                            >
                                {searchLoading ? "Searching..." : "Search"}
                            </button>
                        </div>

                        {searchResults.length > 0 && (
                            <div className="location-search-results">
                                <p>Choose the correct location:</p>

                                {searchResults.map((result, index) => (
                                    <button
                                        type="button"
                                        key={`${result.latitude}-${result.longitude}-${index}`}
                                        className="location-search-result"
                                        onClick={() =>
                                            handleSearchResultSelect(result)
                                        }
                                        disabled={submitting}
                                    >
                                        <span>{result.address}</span>
                                    </button>
                                ))}
                            </div>
                        )}

                        <p className="location-hint">
                            Click anywhere on the map to place the marker.
                            You can also drag the marker to adjust it.
                        </p>

                        <div className="complaint-map">
                            <MapContainer
                                center={DEFAULT_CENTER}
                                zoom={12}
                                scrollWheelZoom
                                className="location-map"
                            >
                                <TileLayer
                                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                />

                                <MapController coordinates={coordinates} />

                                <MapClickHandler
                                    onSelect={handleLocationSelect}
                                />

                                {coordinates && (
                                    <Marker
                                        position={[
                                            coordinates.latitude,
                                            coordinates.longitude
                                        ]}
                                        icon={complaintMarkerIcon}
                                        draggable
                                        eventHandlers={{
                                            dragend: handleMarkerDragEnd
                                        }}
                                    />
                                )}
                            </MapContainer>
                        </div>

                        {coordinates ? (
                            <div className="selected-location-info">
                                <p>Selected complaint location</p>

                                {addressLoading ? (
                                    <span>Finding address...</span>
                                ) : (
                                    <span>
                                        <strong>Address:</strong>{" "}
                                        {detectedAddress || "Address unavailable"}
                                    </span>
                                )}

                                <span>
                                    Latitude: {coordinates.latitude.toFixed(6)}
                                </span>

                                <span>
                                    Longitude: {coordinates.longitude.toFixed(6)}
                                </span>

                                <span>
                                    Selection method: {locationSource}
                                </span>
                            </div>
                        ) : (
                            <p className="location-not-selected">
                                No location selected yet. Use GPS, search,
                                or click on the map.
                            </p>
                        )}

                        <label htmlFor="locationDescription">
                            Nearby landmark or directions (optional)
                        </label>

                        <input
                            id="locationDescription"
                            name="locationDescription"
                            value={formData.locationDescription}
                            onChange={handleChange}
                            placeholder="e.g. Opposite the main entrance"
                            maxLength={300}
                            disabled={submitting}
                        />
                    </section>

                    <label htmlFor="description">Description</label>

                    <textarea
                        id="description"
                        name="description"
                        value={formData.description}
                        onChange={handleChange}
                        placeholder="Describe the issue and how it affects the community..."
                        rows={5}
                        maxLength={2000}
                        required
                        disabled={submitting}
                    />

                    <section className="image-upload-section">
                        <label htmlFor="complaint-images">
                            Upload Images
                        </label>

                        <p className="image-upload-hint">
                            JPG, PNG or WEBP. Maximum 5 images, 5 MB each.
                        </p>

                        <input
                            id="complaint-images"
                            className="image-file-input"
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            multiple
                            onChange={handleImageChange}
                            disabled={submitting}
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
                                            alt={`Complaint image ${index + 1}`}
                                        />

                                        <button
                                            type="button"
                                            className="remove-image-button"
                                            onClick={() =>
                                                handleRemoveImage(index)
                                            }
                                            disabled={submitting}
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
                    </section>

                    <button
                        type="submit"
                        disabled={submitting || addressLoading}
                    >
                        {submitting ? "Submitting report..." : "Submit Report"}
                    </button>
                </form>
            </section>
        </main>
    );
}

export default NewComplaint;
