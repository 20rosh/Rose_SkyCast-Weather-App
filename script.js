
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const RECENT_KEY = "skycast-recent";

const getElement = (id) => document.getElementById(id);

let currentWeather = null;
let currentUnit = "C";
let toastTimeout = null;

const WEATHER_CODES = {
  0: ["Clear sky", "☀️", "sunny"],
  1: ["Mainly clear", "🌤️", "sunny"],
  2: ["Partly cloudy", "⛅", "cloudy"],
  3: ["Overcast", "☁️", "cloudy"],
  45: ["Foggy", "🌫️", "cloudy"],
  48: ["Rime fog", "🌫️", "cloudy"],
  51: ["Light drizzle", "🌦️", "rainy"],
  53: ["Drizzle", "🌦️", "rainy"],
  55: ["Heavy drizzle", "🌧️", "rainy"],
  56: ["Freezing drizzle", "🌧️", "rainy"],
  57: ["Freezing drizzle", "🌧️", "rainy"],
  61: ["Light rain", "🌦️", "rainy"],
  63: ["Rain", "🌧️", "rainy"],
  65: ["Heavy rain", "🌧️", "rainy"],
  66: ["Freezing rain", "🌧️", "rainy"],
  67: ["Heavy freezing rain", "🌧️", "rainy"],
  71: ["Light snow", "🌨️", "snowy"],
  73: ["Snow", "❄️", "snowy"],
  75: ["Heavy snow", "❄️", "snowy"],
  77: ["Snow grains", "🌨️", "snowy"],
  80: ["Rain showers", "🌦️", "rainy"],
  81: ["Rain showers", "🌧️", "rainy"],
  82: ["Heavy rain showers", "⛈️", "rainy"],
  85: ["Snow showers", "🌨️", "snowy"],
  86: ["Heavy snow showers", "❄️", "snowy"],
  95: ["Thunderstorm", "⛈️", "rainy"],
  96: ["Thunderstorm with hail", "⛈️", "rainy"],
  99: ["Thunderstorm with hail", "⛈️", "rainy"],
};

function getWeatherInfo(code) {
  return WEATHER_CODES[code] || ["Unknown", "🌡️", "cloudy"];
}

function showToast(message) {
  const toast = getElement("toast");
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.classList.remove("show");
  }, 3200);
}

function showLoading(message) {
  getElement("city-name").textContent = message;
  getElement("condition").textContent = "Fetching the latest forecast";
  getElement("forecast-grid").innerHTML =
    '<div class="forecast-skeleton">Loading forecast...</div>';
}

function formatForecastDate(dateString) {
  const date = new Date(`${dateString}T12:00:00`);
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function formatTime(isoString) {
  if (!isoString) return "--:--";
  return isoString.slice(-5);
}

function convertTemp(celsius) {
  if (currentUnit === "C") {
    return Math.round(celsius);
  }
  return Math.round((celsius * 9) / 5 + 32);
}

function escapeHtml(text) {
  const map = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  };
  return String(text).replace(/[&<>"']/g, (char) => map[char]);
}

async function searchCity(cityName) {
  const query = cityName.trim();

  if (!query) {
    showToast("Please enter a city name first.");
    getElement("city-input").focus();
    return;
  }

  showLoading(`Searching ${query}...`);

  try {
    const url = `${GEOCODING_URL}?name=${encodeURIComponent(query)}&count=1&language=en&format=json`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("Location search is unavailable. Please try again.");
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
      throw new Error(`Couldn't find "${query}". Check the spelling and try again.`);
    }

    const place = data.results[0];

    await loadWeather({
      name: place.name,
      admin1: place.admin1,
      country: place.country,
      latitude: place.latitude,
      longitude: place.longitude,
    });

    getElement("city-input").value = "";
    saveRecent(place.name);
  } catch (error) {
    showToast(error.message || "Something went wrong while searching.");
    getElement("city-name").textContent = "Location not found";
    getElement("condition").textContent = "Try another city name";
  }
}

async function loadWeather(place) {
  showLoading(`Loading ${place.name}...`);

  const params = new URLSearchParams({
    latitude: place.latitude,
    longitude: place.longitude,
    current:
      "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m",
    daily:
      "weather_code,temperature_2m_max,temperature_2m_min,wind_speed_10m_max,relative_humidity_2m_mean,sunrise,sunset,uv_index_max",
    timezone: "auto",
    forecast_days: "6",
  });

  try {
    const response = await fetch(`${FORECAST_URL}?${params}`);

    if (!response.ok) {
      throw new Error("Weather service could not respond. Please try again shortly.");
    }

    const data = await response.json();

    if (!data.current || !data.daily) {
      throw new Error("Weather data is incomplete for this location.");
    }

    currentWeather = data;
    showWeather(data, place);
  } catch (error) {
    showToast(error.message || "Unable to load weather data.");
    getElement("city-name").textContent = "Weather unavailable";
    getElement("condition").textContent = "Please try again in a moment";
  }
}

function showWeather(data, place) {
  const current = data.current;
  const daily = data.daily;
  const [conditionText, icon, theme] = getWeatherInfo(current.weather_code);

  const locationText = [place.name, place.admin1, place.country]
    .filter(Boolean)
    .join(", ");

  getElement("city-name").textContent = locationText;
  getElement("date-line").textContent = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  getElement("temperature").textContent = convertTemp(current.temperature_2m);
  getElement("unit-symbol").textContent = currentUnit;
  getElement("condition").textContent = conditionText;
  getElement("feels-like").textContent =
    `Feels like ${convertTemp(current.apparent_temperature)}°${currentUnit}`;

  getElement("humidity").textContent = current.relative_humidity_2m ?? "--";
  getElement("wind").textContent = Math.round(current.wind_speed_10m ?? 0);
  getElement("uv-index").textContent = daily.uv_index_max?.[0] ?? "--";
  getElement("side-feels").textContent = Math.round(current.apparent_temperature ?? 0);
  getElement("sunrise").textContent = formatTime(daily.sunrise?.[0]);
  getElement("sunset").textContent = formatTime(daily.sunset?.[0]);

  const weatherArt = getElement("weather-art");
  if (current.is_day) {
    weatherArt.textContent = icon;
  } else if (theme === "rainy") {
    weatherArt.textContent = "🌧️";
  } else {
    weatherArt.textContent = "🌙";
  }

  const themeName = current.is_day ? theme : "night";
  document.body.className = `weather-${themeName} min-h-screen text-white font-sans`;

  showAlert(current.temperature_2m);
  showForecast(daily);
}

function showAlert(temp) {
  const alertBox = getElement("alert-area");

  if (temp > 40) {
    alertBox.textContent = `⚠️ Extreme heat alert: ${Math.round(temp)}°C right now. Stay hydrated and avoid direct sunlight.`;
    alertBox.classList.remove("hidden");
  } else if (temp < 0) {
    alertBox.textContent = `❄️ Freezing temperature alert: ${Math.round(temp)}°C. Dress warmly and watch for ice.`;
    alertBox.classList.remove("hidden");
  } else {
    alertBox.classList.add("hidden");
  }
}

function showForecast(daily) {
  let html = "";

  for (let i = 1; i <= 5; i++) {
    const [label, icon] = getWeatherInfo(daily.weather_code[i]);
    const high = Math.round(daily.temperature_2m_max[i]);
    const low = Math.round(daily.temperature_2m_min[i]);
    const wind = daily.wind_speed_10m_max?.[i];
    const humidity = daily.relative_humidity_2m_mean?.[i];

    html += `
      <article class="forecast-card">
        <p class="forecast-day"><span aria-hidden="true">📅</span> ${formatForecastDate(daily.time[i])}</p>
        <div class="forecast-icon" role="img" aria-label="${label}">${icon}</div>
        <div class="forecast-details">
          <p class="forecast-detail"><span aria-hidden="true">🌡️</span><span>${high}° / ${low}°C</span></p>
          <p class="forecast-detail"><span aria-hidden="true">🌬️</span><span>${wind == null ? "--" : Math.round(wind)} km/h</span></p>
          <p class="forecast-detail"><span aria-hidden="true">💧</span><span>${humidity == null ? "--" : Math.round(humidity)}%</span></p>
        </div>
      </article>
    `;
  }

  getElement("forecast-grid").innerHTML = html;
}

function getRecent() {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY)) || [];
  } catch {
    // Ignore malformed saved searches and start with an empty list.
    return [];
  }
}

function saveRecent(city) {
  const others = getRecent().filter(
    (item) => item.toLowerCase() !== city.toLowerCase()
  );
  const updated = [city, ...others].slice(0, 6);

  localStorage.setItem(RECENT_KEY, JSON.stringify(updated));
  showRecent(updated);
}

function showRecent(list = getRecent()) {
  const select = getElement("recent-cities");

  if (list.length === 0) {
    select.classList.add("hidden");
    return;
  }

  let options = '<option value="">Recent searches</option>';
  for (const city of list) {
    options += `<option value="${escapeHtml(city)}">${escapeHtml(city)}</option>`;
  }

  select.innerHTML = options;
  select.classList.remove("hidden");
}

function useMyLocation() {
  const button = getElement("location-btn");

  if (!window.isSecureContext) {
    showToast("Location needs HTTPS or localhost. You can still search for a city.");
    return;
  }

  if (!navigator.geolocation) {
    showToast("Location is not supported by this browser.");
    return;
  }

  button.disabled = true;
  button.textContent = "Locating...";

  function resetButton() {
    button.disabled = false;
    button.textContent = "◎ Use my location";
  }

  navigator.geolocation.getCurrentPosition(
    async (position) => {
      try {
        await loadWeather({
          name: "Your location",
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        saveRecent("Your location");
      } finally {
        resetButton();
      }
    },
    (error) => {
      const messages = {
        1: "Location permission was denied. Allow access in your browser settings.",
        2: "Couldn't work out your location. Try searching for a city.",
        3: "Location request timed out. Please try again.",
      };
      showToast(messages[error.code] || "Unable to access your location.");
      resetButton();
    },
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
  );
}

function setUnit(newUnit) {
  currentUnit = newUnit;

  getElement("celsius-btn").classList.toggle("active", currentUnit === "C");
  getElement("fahrenheit-btn").classList.toggle("active", currentUnit === "F");

  if (currentWeather) {
    const current = currentWeather.current;
    getElement("temperature").textContent = convertTemp(current.temperature_2m);
    getElement("unit-symbol").textContent = currentUnit;
    getElement("feels-like").textContent =
      `Feels like ${convertTemp(current.apparent_temperature)}°${currentUnit}`;
  }
}

getElement("search-form").addEventListener("submit", (event) => {
  event.preventDefault();
  searchCity(getElement("city-input").value);
});

getElement("location-btn").addEventListener("click", useMyLocation);

getElement("recent-cities").addEventListener("change", (event) => {
  if (event.target.value) {
    searchCity(event.target.value);
  }
});

getElement("celsius-btn").addEventListener("click", () => setUnit("C"));
getElement("fahrenheit-btn").addEventListener("click", () => setUnit("F"));

getElement("year").textContent = new Date().getFullYear();
showRecent();
searchCity("Nagpur");
