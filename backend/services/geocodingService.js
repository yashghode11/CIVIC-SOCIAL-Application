
const cache = new Map();

let requestQueue = Promise.resolve();
let lastRequestTime = 0;

const MIN_REQUEST_INTERVAL = 1100;
const CACHE_DURATION = 24 * 60 * 60 * 1000;

const geocode = async (type, value) => {
    const cacheKey =
    type === "reverse"
        ? `reverse:${Number(value.latitude).toFixed(5)},${Number(value.longitude).toFixed(5)}`
        : `search:${String(value).trim().toLowerCase()}`;

    const cached = cache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
        return cached.data;
    }

    const task = requestQueue.then(async () => {
        const latestCached = cache.get(cacheKey);

        if (latestCached && Date.now() - latestCached.timestamp < CACHE_DURATION) {
            return latestCached.data;
        }

        const elapsed = Date.now() - lastRequestTime;
        const waitTime = Math.max(0, MIN_REQUEST_INTERVAL - elapsed);

        if (waitTime > 0) {
            await new Promise(resolve => setTimeout(resolve, waitTime));
        }

        const url = new URL(
            `https://nominatim.openstreetmap.org/${type}`
        );

        url.searchParams.set("format", "jsonv2");
        url.searchParams.set("addressdetails", "1");

        if (type === "reverse") {
            const { latitude, longitude } = value;

            url.searchParams.set("lat", latitude);
            url.searchParams.set("lon", longitude);
            url.searchParams.set("zoom", "18");
        } else {
            url.searchParams.set("q", value);
            url.searchParams.set("limit", "5");
            url.searchParams.set("countrycodes", "in");
        }

        lastRequestTime = Date.now();

        const response = await fetch(url, {
            headers: {
                "User-Agent": "CivicSocial/1.0",
                "Accept": "application/json"
            },
            signal: AbortSignal.timeout(10000)
        });

        if (!response.ok) {
            throw new Error(`Geocoding service returned status ${response.status}`);
        }

        const result = await response.json();

        if (type === "reverse") {
            if (!result?.display_name) {
                throw new Error("No address found for these coordinates.");
            }

            const data = {
                address: result.display_name,
                addressDetails: result.address || {}
            };

            cache.set(cacheKey, {
                data,
                timestamp: Date.now()
            });

            return data;
        }

        if (!Array.isArray(result) || result.length === 0) {
            throw new Error("No matching locations found.");
        }

        const data = result.map(place => ({
            address: place.display_name,
            latitude: Number(place.lat),
            longitude: Number(place.lon),
            addressDetails: place.address || {}
        }));

        cache.set(cacheKey, {
            data,
            timestamp: Date.now()
        });

        return data;
    });

    requestQueue = task.catch(() => {});

    return task;
};

const reverseGeocode = (latitude, longitude) => {
    const value = { latitude, longitude };
    return geocode("reverse", value);
};

const searchAddress = (query) => {
    return geocode("search", query);
};

module.exports = {
    reverseGeocode,
    searchAddress
};
