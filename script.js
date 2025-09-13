const apiKey = "667c7f043d564d5492785208251209";
let currentCity = "Gaya";

const canvas = document.createElement("canvas");
canvas.id = "animationCanvas";
canvas.style.position = "absolute";
canvas.style.top = "0";
canvas.style.left = "0";
canvas.style.width = "100%";
canvas.style.height = "100%";
canvas.style.zIndex = "-1 "; // stays behind UI
document.body.appendChild(canvas);

const ctx = canvas.getContext("2d");
resizeCanvas();
window.addEventListener("resize", resizeCanvas);

let particles = [];
let isDayTime = true;

// 🎨 Resize Canvas to Full Window
function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

// 🌌 Create Particles (Stars or Birds)
function createParticles(isDay) {
  particles = [];
  const count = isDay ? 25 : 80;
  for (let i = 0; i < count; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      size: isDay ? 5 : Math.random() * 2 + 1,
      speedX: isDay ? (Math.random() * 1.5 + 0.3) : 0,
      speedY: isDay ? 0 : Math.random() * 0.6 + 0.2,
      wingOffset: 0 // for bird wing animation
    });
  }
}

// 🖌 Draw Particles
function drawParticles() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  particles.forEach(p => {
    ctx.beginPath();
    if (isDayTime) {
      // 🐦 Bird Animation (Triangle with Wing Flap)
      const wingFlap = Math.sin(p.wingOffset) * 3;
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + 10, p.y + wingFlap);
      ctx.lineTo(p.x, p.y + 6);
      ctx.closePath();
      ctx.fillStyle = "rgba(204, 114, 114, 0.7)";
      ctx.fill();
      p.x += p.speedX;
      p.wingOffset += 0.2;
      if (p.x > canvas.width) p.x = 0;
    } else {
      // 🌟 Stars
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = "white";
      ctx.fill();
      p.y += p.speedY;
      if (p.y > canvas.height) p.y = 0;
    }
  });
  requestAnimationFrame(drawParticles);
}

// 🌡 Fetch Current Weather + AQI
async function fetchCurrentWeather(city = currentCity) {
  try {
    const res = await fetch(
      `https://api.weatherapi.com/v1/current.json?key=${apiKey}&q=${encodeURIComponent(city)}&aqi=yes`
    );
    const data = await res.json();

    document.getElementById("city").innerText = `${data.location.name}, ${data.location.country}`;
    document.getElementById("temp").innerText = `${data.current.temp_c.toFixed(1)}°C`;
    document.getElementById("condition").innerText = data.current.condition.text;
    // ✅ Extra Weather Details
let extraBox = document.getElementById("extra-details");
if (!extraBox) {
  extraBox = document.createElement("div");
  extraBox.id = "extra-details";
  extraBox.style.marginTop = "10px";
  extraBox.style.fontSize = "14px";
  document.querySelector(".current-weather").appendChild(extraBox);
}

// Get sunrise/sunset data (fetch forecast only if needed)
const forecastRes = await fetch(
  `https://api.weatherapi.com/v1/forecast.json?key=${apiKey}&q=${encodeURIComponent(city)}&days=1`
);
const forecastData = await forecastRes.json();
const astro = forecastData.forecast.forecastday[0].astro;

extraBox.innerHTML = `
  <p>🌡️ Feels Like: ${data.current.feelslike_c.toFixed(1)}°C</p>
  <p>💨 Wind: ${data.current.wind_kph} km/h ${data.current.wind_dir}</p>
  <p>💧 Humidity: ${data.current.humidity}%</p>
  <p>🔆 UV Index: ${data.current.uv}</p>
  <p>🌡️ Pressure: ${data.current.pressure_mb} hPa</p>
  <p>🌅 Sunrise: ${astro.sunrise}</p>
  <p>🌇 Sunset: ${astro.sunset}</p>
  <p>👁️ Visibility: ${data.current.vis_km} km</p>  
`;

    // AQI
    const aqi = data.current.air_quality["pm2_5"];
    let aqiBox = document.getElementById("aqi");
    if (!aqiBox) {
      aqiBox = document.createElement("p");
      aqiBox.id = "aqi";
      aqiBox.style.fontWeight = "bold";
      aqiBox.style.padding = "5px 10px";
      aqiBox.style.borderRadius = "10px";
      document.querySelector(".current-weather").appendChild(aqiBox);
    }
    let aqiCategory = getAQICategory(aqi);
    let aqiColor = getAQIColor(aqi);
    // Clear old content & create new with color dot
aqiBox.innerHTML = `
  <span style="
    display:inline-block;
    width:16px;
    height:15px;
    border-radius:50%;
    background:${aqiColor.bg};
    margin-right:4px;
    vertical-align:middle;
  "></span>
  AQI: ${aqi.toFixed(1)} (${aqiCategory})
`;

// Reset background and text colors (no box color)
aqiBox.style.backgroundColor = "transparent";
aqiBox.style.color = "inherit";

    // 🎆 Update Animation Based on Day/Night
    isDayTime = data.current.is_day === 1;
    createParticles(isDayTime);

    updateTimeSmooth(data.location.localtime);
  } catch (err) {
    console.error("Current weather fetch failed:", err);
  }
}

// AQI Helpers
function getAQICategory(aqi) {
  if (aqi <= 50) return "Good";
  if (aqi <= 100) return "Moderate";
  if (aqi <= 150) return "Unhealthy for Sensitive";
  if (aqi <= 200) return "Unhealthy";
  if (aqi <= 300) return "Very Unhealthy";
  return "Hazardous";
}
function getAQIColor(aqi) {
  if (aqi <= 50) return { bg: "#4CAF50", text: "#fff" };
  if (aqi <= 100) return { bg: "#FFEB3B", text: "#000" };
  if (aqi <= 150) return { bg: "#FF9800", text: "#fff" };
  if (aqi <= 200) return { bg: "#F44336", text: "#fff" };
  if (aqi <= 300) return { bg: "#6A1B9A", text: "#fff" };
  return { bg: "#4E342E", text: "#fff" };
}

// 🌦 Forecast
async function fetchForecast(city = currentCity) {
  try {
    const res = await fetch(
      `https://api.weatherapi.com/v1/forecast.json?key=${apiKey}&q=${encodeURIComponent(city)}&days=5&aqi=yes&alerts=yes`
    );
    const data = await res.json();

    

    const hourlyBox = document.getElementById("hourly");
    hourlyBox.innerHTML = "";
    data.forecast.forecastday[0].hour.forEach(hour => {
      const card = document.createElement("div");
      card.classList.add("hour-card");
      const hourTime = new Date(hour.time);
      const formattedHour = hourTime.toLocaleTimeString("en-GB", {
        hour: "2-digit", minute: "2-digit", hour12: false
      });
      card.innerHTML = `<p>${formattedHour}</p><img src="https:${hour.condition.icon}"><p>${hour.temp_c.toFixed(1)}°C</p>`;
      hourlyBox.appendChild(card);
    });

    const dailyBox = document.getElementById("daily");
    dailyBox.innerHTML = "";
    data.forecast.forecastday.forEach(day => {
      const card = document.createElement("div");
      card.classList.add("day-card");
      const date = new Date(day.date);
      const weekday = date.toLocaleDateString("en-GB", { weekday: "short" });
      card.innerHTML = `<p>${weekday}</p><img src="https:${day.day.condition.icon}"><p>${day.day.avgtemp_c.toFixed(1)}°C</p>`;
      dailyBox.appendChild(card);
    });

  } catch (err) {
    console.error("Forecast fetch failed:", err);
  }
}

// ⏱ Smooth Time Update
let currentTime;
function updateTimeSmooth(localtime) {
  currentTime = new Date(localtime);
  function tick() {
    currentTime.setSeconds(currentTime.getSeconds() + 1);
    document.getElementById("date").innerText = currentTime.toLocaleString("en-GB", {
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false
    });
  }
  clearInterval(window.timeInterval);
  window.timeInterval = setInterval(tick, 1000);
  tick();
}

// Search + Theme
function searchCity() {
  const city = document.getElementById("search").value;
  if (city) {
    currentCity = city;
    fetchCurrentWeather(city);
    fetchForecast(city);
  }
}
document.getElementById("searchBtn").addEventListener("click", searchCity);
document.getElementById("search").addEventListener("keypress", (e) => {
  if (e.key === "Enter") searchCity();
});
document.getElementById("goldenHourBtn").addEventListener("click", async () => {
  const res = await fetch(
    `https://api.weatherapi.com/v1/forecast.json?key=${apiKey}&q=${encodeURIComponent(currentCity)}&days=1`
  );
  const data = await res.json();
  const sunrise = data.forecast.forecastday[0].astro.sunrise;
  const sunset = data.forecast.forecastday[0].astro.sunset;
  alert(`📸 Golden Hour:
Best Time: 1 hour after ${sunrise} & 1 hour before ${sunset}`);
});

document.getElementById("rainAlertBtn").addEventListener("click", async () => {
  try {
    const res = await fetch(
      `https://api.weatherapi.com/v1/forecast.json?key=${apiKey}&q=${encodeURIComponent(currentCity)}&days=1`
    );
    const data = await res.json();

    const day = data.forecast.forecastday[0].day;
    const willRain = day.daily_will_it_rain;
    const chanceOfRain = day.daily_chance_of_rain;

    if (willRain === 1 || chanceOfRain > 20) {
      alert(`☔ Rain Alert for ${currentCity}!\nChance of Rain: ${chanceOfRain}%`);
    } else {
      alert(`🌤 No rain expected today in ${currentCity}.`);
    }
  } catch (err) {
    console.error("Rain alert fetch failed:", err);
    alert("⚠ Unable to fetch rain information right now.");
  }
});

document.getElementById("themeToggle").addEventListener("click", () => {
  const app = document.getElementById("app");
  if (app.classList.contains("light-theme")) {
    app.classList.remove("light-theme");
    app.classList.add("dark-theme");
    document.body.classList.add("dark");
    document.getElementById("themeToggle").innerText = "☀️";
  } else {
    app.classList.remove("dark-theme");
    app.classList.add("light-theme");
    document.body.classList.remove("dark");
    document.getElementById("themeToggle").innerText = "🌙";
  }
});

// Init
fetchCurrentWeather();
fetchForecast();
drawParticles();
setInterval(() => fetchCurrentWeather(currentCity), 30000);
setInterval(() => fetchForecast(currentCity), 300000);
// Array to hold active alerts
let weatherAlerts = [
  {
    id: "uvAlert",
    description: "Notify me if the UV Index goes above 7",
    check: (current, forecast) => current.uv > 7
  },
  {
    id: "tempAlert",
    description: "Let me know if the temperature will drop below 15°C tomorrow morning",
    check: (current, forecast) => {
      if (!forecast.forecastday[1]) return false; // ensure tomorrow data exists
      return forecast.forecastday[1].hour[6].temp_c < 15; // 6 AM tomorrow
    }
  }
];

// Function to check alerts
async function checkWeatherAlerts() {
  try {
    const resCurrent = await fetch(
      `https://api.weatherapi.com/v1/current.json?key=${apiKey}&q=${encodeURIComponent(currentCity)}`
    );
    const current = await resCurrent.json();

    const resForecast = await fetch(
      `https://api.weatherapi.com/v1/forecast.json?key=${apiKey}&q=${encodeURIComponent(currentCity)}&days=2`
    );
    const forecast = await resForecast.json();

    weatherAlerts.forEach(alert => {
      if (alert.check(current.current, forecast)) {
        // Trigger alert
        alertUser(alert.description);
      }
    });
  } catch (err) {
    console.error("Weather alert check failed:", err);
  }
}

// Simple alert function (can be replaced with push notifications)
function alertUser(message) {
  console.log("⚠ Weather Alert:", message);
  // Optional: browser notification
  if (Notification.permission === "granted") {
    new Notification("Weather Alert", { body: message });
  } else if (Notification.permission !== "denied") {
    Notification.requestPermission().then(permission => {
      if (permission === "granted") {
        new Notification("Weather Alert", { body: message });
      }
    });
  }
}

// Check alerts every 30 minutes
setInterval(checkWeatherAlerts, 30 * 60 * 1000);
checkWeatherAlerts(); // initial check
// Get modal and button
const modal = document.getElementById("userReportModal");
const openBtn = document.getElementById("userReportBtn");
const closeBtn = document.querySelector(".closeBtn");

// Open modal
openBtn.addEventListener("click", () => {
  modal.style.display = "block";
});

// Close modal
closeBtn.addEventListener("click", () => {
  modal.style.display = "none";
});

// Close if user clicks outside the modal content
window.addEventListener("click", (e) => {
  if (e.target === modal) {
    modal.style.display = "none";
  }
});

// Handle form submission
document.getElementById("reportForm").addEventListener("submit", (e) => {
  e.preventDefault();
  
  const text = document.getElementById("reportText").value;
  const file = document.getElementById("reportFile").files[0];
  
  // For now, just log the report
  console.log("User Report:", text);
  if (file) console.log("Uploaded file:", file.name);
  
  alert("Report submitted successfully!");
  
  // Reset form
  document.getElementById("reportForm").reset();
  modal.style.display = "none";
});


