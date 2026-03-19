const statusEl = document.getElementById("status");
const counterEl = document.getElementById("counter");
const placeNameEl = document.getElementById("placeName");
const placeCoordsEl = document.getElementById("placeCoords");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const jsonFileInput = document.getElementById("jsonFileInput");

// Replace with your real API key from Google Cloud Console.
const GOOGLE_MAPS_API_KEY = "AIzaSyBu4v13OfcvsrT4mHUWVefY3ynHfyP0bf8";

let places = [];
let currentIndex = 0;
let map = null;
let marker = null;

function showStatus(message) {
  statusEl.textContent = message || "";
}

function isValidPlace(place) {
  return (
    place &&
    Number.isFinite(Number(place.id)) &&
    Number.isFinite(Number(place.lat)) &&
    Number.isFinite(Number(place.lon))
  );
}

function normalizePlaces(rawData) {
  if (!Array.isArray(rawData)) {
    throw new Error("JSON must be an array of places.");
  }

  const normalized = rawData
    .filter(isValidPlace)
    .sort((a, b) => Number(a.id) - Number(b.id))
    .map((place) => ({
      id: Number(place.id),
      canonicalName: String(place.canonicalName || "Unnamed place"),
      lat: Number(place.lat),
      lon: Number(place.lon),
    }));

  if (!normalized.length) {
    throw new Error("No valid places found. Each place needs id, lat, and lon.");
  }

  return normalized;
}

function setPlaces(rawData) {
  places = normalizePlaces(rawData);
  currentIndex = 0;
  updateView();
}

function updateView() {
  if (!map || !places.length) {
    counterEl.textContent = "0 / 0";
    placeNameEl.textContent = map ? "No places found" : "Map not loaded";
    placeCoordsEl.textContent = "";
    prevBtn.disabled = true;
    nextBtn.disabled = true;
    return;
  }

  const place = places[currentIndex];
  const lat = Number(place.lat);
  const lon = Number(place.lon);

  if (marker) {
    marker.setMap(null);
  }

  marker = new google.maps.Marker({
    position: { lat, lng: lon },
    map,
    title: `${place.id} - ${place.canonicalName}`,
  });

  map.setCenter({ lat, lng: lon });
  map.setZoom(17);

  counterEl.textContent = `${currentIndex + 1} / ${places.length}`;
  placeNameEl.textContent = `${place.id} - ${place.canonicalName}`;
  placeCoordsEl.textContent = `${lat.toFixed(6)}, ${lon.toFixed(6)}`;

  prevBtn.disabled = currentIndex === 0;
  nextBtn.disabled = currentIndex === places.length - 1;
}

function goPrev() {
  if (currentIndex > 0) {
    currentIndex -= 1;
    updateView();
  }
}

function goNext() {
  if (currentIndex < places.length - 1) {
    currentIndex += 1;
    updateView();
  }
}

prevBtn.addEventListener("click", goPrev);
nextBtn.addEventListener("click", goNext);

window.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") goPrev();
  if (event.key === "ArrowRight") goNext();
});

jsonFileInput.addEventListener("change", async (event) => {
  const [file] = event.target.files || [];
  if (!file) return;

  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    setPlaces(parsed);
    showStatus(`Loaded ${places.length} places from ${file.name}.`);
  } catch (error) {
    showStatus(`Upload error: ${error.message}`);
  } finally {
    jsonFileInput.value = "";
  }
});

function loadGoogleMapsApi() {
  return new Promise((resolve, reject) => {
    if (window.google?.maps) {
      resolve();
      return;
    }

    if (!GOOGLE_MAPS_API_KEY || GOOGLE_MAPS_API_KEY === "YOUR_GOOGLE_MAPS_API_KEY") {
      reject(
        new Error(
          "Missing Google Maps API key. Set GOOGLE_MAPS_API_KEY in app.js."
        )
      );
      return;
    }

    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(GOOGLE_MAPS_API_KEY)}`;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Google Maps script."));
    document.head.appendChild(script);
  });
}

async function init() {
  try {
    await loadGoogleMapsApi();
    map = new google.maps.Map(document.getElementById("map"), {
      center: { lat: 18.14, lng: -15.94 },
      zoom: 13,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: true,
    });

    showStatus("Upload a JSON file to get started.");
    updateView();
  } catch (error) {
    showStatus(`Error: ${error.message}`);
    counterEl.textContent = "0 / 0";
    placeNameEl.textContent = "Failed to load places";
    placeCoordsEl.textContent = "";
    prevBtn.disabled = true;
    nextBtn.disabled = true;
  }
}

init();
