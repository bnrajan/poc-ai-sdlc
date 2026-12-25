const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { WeatherAdapter } = require("./lib/weather-adapter");

const PUBLIC_DIR = path.join(__dirname, "public");
const weatherAdapter = new WeatherAdapter();
const pendingLocations = new Map();

function sendJson(response, status, body) {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
}

async function readJson(request) {
  let body = "";
  for await (const chunk of request) body += chunk;
  if (!body) return {};
  return JSON.parse(body);
}

function validateForecast(forecast) {
  if (typeof forecast?.currentTemperature !== "number") {
    throw new Error("Forecast response missing current temperature.");
  }
  if (!Array.isArray(forecast.hourly) || forecast.hourly.length === 0) {
    throw new Error("Forecast response missing hourly temperature data.");
  }
  if (forecast.hourly.some(point =>
    typeof point?.time !== "string" ||
    typeof point?.temperature !== "number"
  )) {
    throw new Error("Forecast response has malformed hourly temperature data.");
  }
  return forecast;
}

function createServer(adapter = weatherAdapter) {
  return http.createServer(async (request, response) => {
    const url = new URL(request.url, "http://localhost");

    try {
      if (request.method === "POST" && url.pathname === "/api/geocode") {
        const { city, country } = await readJson(request);
        if (!city?.trim()) {
          sendJson(response, 400, { error: "City is required." });
          return;
        }

        const match = await adapter.geocode(city.trim(), country?.trim() || "");
        if (!match) {
          sendJson(response, 404, { state: "no_match", error: "No matching location was found." });
          return;
        }

        const lookupId = crypto.randomUUID();
        pendingLocations.set(lookupId, match);
        sendJson(response, 200, { lookupId, match });
        return;
      }

      if (request.method === "POST" && url.pathname === "/api/confirm") {
        const { lookupId } = await readJson(request);
        if (!lookupId || !pendingLocations.has(lookupId)) {
          sendJson(response, 400, { error: "Location confirmation is invalid or expired." });
          return;
        }
        pendingLocations.set(lookupId, { ...pendingLocations.get(lookupId), confirmed: true });
        sendJson(response, 200, { confirmed: true });
        return;
      }

      if (request.method === "POST" && url.pathname === "/api/forecast") {
        const { lookupId } = await readJson(request);
        const match = pendingLocations.get(lookupId);
        if (!match?.confirmed) {
          sendJson(response, 403, { error: "Location must be confirmed before forecast lookup." });
          return;
        }

        const forecast = validateForecast(await adapter.forecast(match.latitude, match.longitude));
        pendingLocations.delete(lookupId);
        sendJson(response, 200, forecast);
        return;
      }

      if (request.method === "POST" && url.pathname === "/api/cancel") {
        const { lookupId } = await readJson(request);
        pendingLocations.delete(lookupId);
        sendJson(response, 200, { cancelled: true });
        return;
      }

      if (request.method === "GET") {
        let relativePath = url.pathname === "/" ? "/index.html" : url.pathname;
        relativePath = path.normalize(relativePath).replace(/^(\.\.[/\\])+/, "");
        const filePath = path.join(PUBLIC_DIR, relativePath);
        if (filePath.startsWith(PUBLIC_DIR) && fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
          const contentTypes = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript" };
          response.writeHead(200, { "content-type": contentTypes[path.extname(filePath)] || "application/octet-stream" });
          fs.createReadStream(filePath).pipe(response);
          return;
        }
      }

      sendJson(response, 404, { error: "Not found." });
    } catch (error) {
      sendJson(response, 502, { error: error.message || "Weather API request failed." });
    }
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  createServer().listen(port, () => console.log(`Weather app listening on http://localhost:${port}`));
}

module.exports = { createServer };
