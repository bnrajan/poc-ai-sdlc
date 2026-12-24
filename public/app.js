const chat = document.querySelector("#chat");
const form = document.querySelector("#weather-form");
const lookupButton = document.querySelector("#lookup-button");
const cityInput = document.querySelector("#city");
const countryInput = document.querySelector("#country");
let currentLookupId = null;

function addMessage(html, type = "assistant") {
  const article = document.createElement("article");
  article.className = `message ${type}`;
  article.innerHTML = html;
  chat.append(article);
  chat.scrollTop = chat.scrollHeight;
  return article;
}

function setLoading(isLoading) {
  lookupButton.disabled = isLoading;
  cityInput.disabled = isLoading;
  countryInput.disabled = isLoading;
}

async function postJson(path, body) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed.");
  return data;
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (lookupButton.disabled) return;

  const city = cityInput.value.trim();
  const country = countryInput.value.trim();
  addMessage(`${escapeHtml(city)}, ${escapeHtml(country)}`, "user");
  setLoading(true);
  addMessage("Looking up the location...");

  try {
    const result = await postJson("/api/geocode", { city, country });
    currentLookupId = result.lookupId;
    const locationName = [result.match.name, result.match.admin1, result.match.country].filter(Boolean).join(", ");
    addMessage(`
      <div class="location-card">
        <strong>${escapeHtml(locationName)}</strong>
        <span class="coordinates">Latitude ${formatCoordinate(result.match.latitude)}, Longitude ${formatCoordinate(result.match.longitude)}</span>
        <div class="actions">
          <button id="confirm-location" type="button">Confirm location</button>
          <button id="reject-location" class="secondary" type="button">Choose another</button>
        </div>
      </div>
    `);
    document.querySelector("#confirm-location").addEventListener("click", confirmLocation);
    document.querySelector("#reject-location").addEventListener("click", rejectLocation);
  } catch (error) {
    if (error.message.includes("No matching location")) {
      addMessage("No matching location was found. Try a more specific city or country.", "error");
    } else {
      addMessage(`Location lookup failed: ${escapeHtml(error.message)}`, "error");
    }
  } finally {
    setLoading(false);
  }
});

async function confirmLocation() {
  if (!currentLookupId) return;
  document.querySelector("#confirm-location").disabled = true;
  document.querySelector("#reject-location").disabled = true;
  addMessage("Fetching the confirmed forecast...");
  try {
    await postJson("/api/confirm", { lookupId: currentLookupId });
    const forecast = await postJson("/api/forecast", { lookupId: currentLookupId });
    addMessage(`
      <div class="chart-card">
        <h2>Current temperature: ${forecast.currentTemperature}${forecast.temperatureUnit}</h2>
        <div id="hourly-chart"></div>
      </div>
    `);
    WeatherChart.drawChart(document.querySelector("#hourly-chart"), forecast.hourly, forecast.temperatureUnit);
  } catch (error) {
    addMessage(`Forecast lookup failed: ${escapeHtml(error.message)}`, "error");
  } finally {
    currentLookupId = null;
  }
}

async function rejectLocation() {
  if (currentLookupId) await postJson("/api/cancel", { lookupId: currentLookupId }).catch(() => {});
  currentLookupId = null;
  addMessage("Location rejected. Enter another city and country.", "assistant");
  cityInput.focus();
}

function formatCoordinate(value) {
  return Number(value).toFixed(4);
}

function escapeHtml(value) {
  const element = document.createElement("span");
  element.textContent = String(value);
  return element.innerHTML;
}
