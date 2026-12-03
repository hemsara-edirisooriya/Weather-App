const state = {
  latitude: 51.5072,
  longitude: -0.1276,
  locationName: "London",
  unit: "celsius",
  savedCities: [
    { name: "Tokyo", latitude: 35.6762, longitude: 139.6503 },
    { name: "New York", latitude: 40.7128, longitude: -74.006 }
  ]
};

const elements = {
  forecast: document.querySelector("#forecast"),
  locationLabel: document.querySelector("#locationLabel"),
  searchForm: document.querySelector("#searchForm"),
  searchInput: document.querySelector("#searchInput"),
  locationBtn: document.querySelector("#locationBtn"),
  refreshBtn: document.querySelector("#refreshBtn"),
  yLabels: document.querySelector("#yLabels"),
  bars: document.querySelector("#bars"),
  hourlyStrip: document.querySelector("#hourlyStrip"),
  cities: document.querySelector("#cities"),
  toast: document.querySelector("#toast"),
  celsiusBtn: document.querySelector("#celsiusBtn"),
  fahrenheitBtn: document.querySelector("#fahrenheitBtn"),
  lightTheme: document.querySelector("#lightTheme"),
  darkTheme: document.querySelector("#darkTheme"),
  addLocationBtn: document.querySelector("#addLocationBtn"),
  googleMap: document.querySelector("#googleMap"),
  mapLink: document.querySelector("#mapLink"),
  highlights: document.querySelector("#highlights")
};

function weatherInfo(code) {
  if (code === 0) return { icon: "☀", label: "Clear sky" };
  if (code <= 3) return { icon: "☁", label: "Cloudy" };
  if (code <= 48) return { icon: "🌫", label: "Fog" };
  if (code <= 67) return { icon: "🌦", label: "Rain" };
  if (code <= 77) return { icon: "❄", label: "Snow" };
  if (code <= 82) return { icon: "🌧", label: "Rain showers" };
  if (code <= 86) return { icon: "🌨", label: "Snow showers" };
  return { icon: "⛈", label: "Thunderstorm" };
}

function updateWeatherBackground(code, isDay) {
  let scene = "cloud";

  if (isDay === 0) {
    scene = "night";
  } else if (code === 0) {
    scene = "clear";
  } else if (code <= 3) {
    scene = "cloud";
  } else if (code <= 48) {
    scene = "fog";
  } else if (code <= 67) {
    scene = "rain";
  } else if (code <= 77) {
    scene = "snow";
  } else if (code <= 82) {
    scene = "rain";
  } else if (code <= 86) {
    scene = "snow";
  } else {
    scene = "thunder";
  }

  document.body.classList.remove(
    "weather-clear",
    "weather-cloud",
    "weather-fog",
    "weather-rain",
    "weather-snow",
    "weather-thunder",
    "weather-night"
  );
  document.body.classList.add(`weather-${scene}`);
  document.body.dataset.weather = scene;
}

function formatDay(dateText, index) {
  if (index === 0) return "Today";
  return new Intl.DateTimeFormat("en", { weekday: "short" }).format(new Date(`${dateText}T12:00:00`));
}

function temperature(value) {
  return Math.round(value);
}

function unitSymbol() {
  return state.unit === "celsius" ? "°C" : "°F";
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => elements.toast.classList.remove("show"), 3000);
}

async function fetchWeather(latitude, longitude) {
  const params = new URLSearchParams({
    latitude,
    longitude,
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m",
    hourly: "temperature_2m,precipitation_probability",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max",
    temperature_unit: state.unit,
    wind_speed_unit: "kmh",
    timezone: "auto",
    forecast_days: "7"
  });
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
  if (!response.ok) throw new Error("Weather data is unavailable.");
  return response.json();
}

function renderForecast(data) {
  const current = data.current;
  const daily = data.daily;
  const info = weatherInfo(current.weather_code);
  const cards = [];
  updateWeatherBackground(current.weather_code, current.is_day);
  const sunrise = daily.sunrise?.[0]?.slice(11, 16) || "--:--";
  const sunset = daily.sunset?.[0]?.slice(11, 16) || "--:--";
  elements.highlights.innerHTML = `
    <article class="highlight highlight-sun">
      <span class="highlight-icon" aria-hidden="true">☀</span>
      <div><small>Sunrise · Sunset</small><strong>${sunrise} · ${sunset}</strong></div>
    </article>
    <article class="highlight">
      <small>High / low</small>
      <strong>${temperature(daily.temperature_2m_max[0])}° / ${temperature(daily.temperature_2m_min[0])}°</strong>
    </article>
    <article class="highlight">
      <small>Rain chance</small>
      <strong>${daily.precipitation_probability_max?.[0] ?? 0}%</strong>
    </article>
  `;

  cards.push(`
    <article class="day today">
      <div class="today-head"><span>Today</span><span>${temperature(current.temperature_2m)}${unitSymbol()}</span></div>
      <div class="today-body">
        <div class="temp">${temperature(current.temperature_2m)}${unitSymbol()}</div>
        <div class="big-icon" aria-label="${info.label}">${info.icon}</div>
      </div>
      <div class="today-meta">
        <span>Feels <b>${temperature(current.apparent_temperature)}°</b></span>
        <span>Humidity <b>${current.relative_humidity_2m}%</b></span>
        <span>Wind <b>${Math.round(current.wind_speed_10m)} km/h</b></span>
        <span>Rain <b>${current.precipitation} mm</b></span>
      </div>
    </article>
  `);

  for (let i = 1; i < daily.time.length; i++) {
    const dayInfo = weatherInfo(daily.weather_code[i]);
    cards.push(`
      <article class="day">
        <h4>${formatDay(daily.time[i], i)}</h4>
        <div class="ico" title="${dayInfo.label}" aria-label="${dayInfo.label}">${dayInfo.icon}</div>
        <div class="deg">${temperature(daily.temperature_2m_max[i])}°</div>
      </article>
    `);
  }
  elements.forecast.innerHTML = cards.join("");
}

function renderHourly(data) {
  let startIndex = 0;
  const now = new Date();
  for (let i = 0; i < data.hourly.time.length; i++) {
    const hour = new Date(data.hourly.time[i]);
    if (hour >= now) {
      startIndex = i;
      break;
    }
  }
  const hours = data.hourly.time.slice(startIndex, startIndex + 12);
  const temperatures = data.hourly.temperature_2m.slice(startIndex, startIndex + 12);
  const probabilities = data.hourly.precipitation_probability.slice(startIndex, startIndex + 12);

  elements.hourlyStrip.innerHTML = hours.map((time, index) => `
    <article class="hour">
      <span>${index === 0 ? "Now" : new Intl.DateTimeFormat("en", { hour: "numeric" }).format(new Date(time))}</span>
      <strong>${temperature(temperatures[index])}${unitSymbol()}</strong>
      <small>${probabilities[index] ?? 0}% rain</small>
    </article>
  `).join("");

  const max = Math.max(...temperatures);
  const min = Math.min(...temperatures);
  elements.yLabels.innerHTML = `
    <span>${temperature(max)}°</span>
    <span>${temperature((max + min) / 2)}°</span>
    <span>${temperature(min)}°</span>
  `;
  elements.bars.innerHTML = temperatures.map((value, index) => {
    const range = max - min || 1;
    const height = 35 + ((value - min) / range) * 65;
    const label = index === 0 ? "Now" : new Intl.DateTimeFormat("en", { hour: "numeric" }).format(new Date(hours[index]));
    return `<div class="bar" style="--h:${height}%"><i>${label}</i></div>`;
  }).join("");
}

async function loadMainWeather() {
  elements.forecast.innerHTML = '<div class="loading-card">Loading weather...</div>';
  try {
    const data = await fetchWeather(state.latitude, state.longitude);
    renderForecast(data);
    renderHourly(data);
  } catch (error) {
    elements.forecast.innerHTML = '<div class="loading-card error-card">Unable to load weather.</div>';
    showToast(error.message);
  }
}

async function loadSavedCities() {
  elements.cities.innerHTML = state.savedCities.map(city => `
    <button class="city" type="button" data-city="${city.name}">
      <div><h4>${city.name}</h4><small>Loading...</small></div>
      <div class="city-r"><span class="ico">•</span><b>--°</b></div>
    </button>
  `).join("");

  for (const city of state.savedCities) {
    try {
      const data = await fetchWeather(city.latitude, city.longitude);
      const card = elements.cities.querySelector(`[data-city="${CSS.escape(city.name)}"]`);
      if (!card) continue;
      const info = weatherInfo(data.current.weather_code);
      card.innerHTML = `
        <div><h4>${city.name}</h4><small>${info.label}</small></div>
        <div class="city-r"><span class="ico">${info.icon}</span><b>${temperature(data.current.temperature_2m)}°</b></div>
      `;
      card.addEventListener("click", () => selectLocation(city.latitude, city.longitude, city.name));
    } catch {
      // Keep the app usable if an individual location cannot be loaded.
    }
  }
}

async function searchCity(query) {
  if (!query.trim()) return;
  elements.searchInput.disabled = true;
  try {
    const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`);
    if (!response.ok) throw new Error("Search failed.");
    const data = await response.json();
    if (!data.results?.length) {
      showToast("City not found.");
      return;
    }
    const result = data.results[0];
    const name = [result.name, result.country_code].filter(Boolean).join(", ");
    await selectLocation(result.latitude, result.longitude, name);
  } catch (error) {
    showToast(error.message);
  } finally {
    elements.searchInput.disabled = false;
  }
}

async function selectLocation(latitude, longitude, name) {
  state.latitude = latitude;
  state.longitude = longitude;
  state.locationName = name;
  elements.locationLabel.textContent = name;
  updateMap(latitude, longitude);
  await loadMainWeather();
  showToast(`Weather updated for ${name}`);
}

function updateMap(latitude, longitude) {
  const coordinates = `${latitude},${longitude}`;
  elements.googleMap.src = `https://maps.google.com/maps?q=${encodeURIComponent(coordinates)}&z=10&output=embed`;
  elements.mapLink.href = `https://www.google.com/maps?q=${encodeURIComponent(coordinates)}`;
}

elements.searchForm.addEventListener("submit", event => {
  event.preventDefault();
  searchCity(elements.searchInput.value);
});

elements.locationBtn.addEventListener("click", () => {
  if (!navigator.geolocation) {
    showToast("Geolocation is not supported by this browser.");
    return;
  }
  elements.locationBtn.disabled = true;
  navigator.geolocation.getCurrentPosition(async position => {
    await selectLocation(position.coords.latitude, position.coords.longitude, "My location");
    elements.locationBtn.disabled = false;
  }, error => {
    elements.locationBtn.disabled = false;
    showToast(error.code === 1 ? "Location permission was denied." : "Could not get your location.");
  });
});

elements.refreshBtn.addEventListener("click", async () => {
  elements.refreshBtn.disabled = true;
  await loadMainWeather();
  elements.refreshBtn.disabled = false;
  showToast("Forecast refreshed");
});

elements.celsiusBtn.addEventListener("click", () => setUnit("celsius"));
elements.fahrenheitBtn.addEventListener("click", () => setUnit("fahrenheit"));

function setUnit(unit) {
  state.unit = unit;
  elements.celsiusBtn.classList.toggle("active", unit === "celsius");
  elements.fahrenheitBtn.classList.toggle("active", unit === "fahrenheit");
  loadMainWeather();
  loadSavedCities();
}

elements.lightTheme.addEventListener("click", () => setTheme(true));
elements.darkTheme.addEventListener("click", () => setTheme(false));

function setTheme(light) {
  document.body.classList.toggle("light-theme", light);
  elements.lightTheme.classList.toggle("active", light);
  elements.darkTheme.classList.toggle("active", !light);
  localStorage.setItem("weather-theme", light ? "light" : "dark");
}

elements.addLocationBtn.addEventListener("click", () => {
  elements.searchInput.focus();
  document.querySelector(".search").scrollIntoView({ behavior: "smooth" });
});

if (localStorage.getItem("weather-theme") === "light") setTheme(true);

if (navigator.geolocation) {
  navigator.geolocation.getCurrentPosition(async position => {
    await selectLocation(position.coords.latitude, position.coords.longitude, "My location");
  }, () => {
    elements.locationLabel.textContent = state.locationName;
  });
} else {
  elements.locationLabel.textContent = state.locationName;
}

loadMainWeather();
loadSavedCities();
