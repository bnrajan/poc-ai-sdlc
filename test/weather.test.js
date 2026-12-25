const test = require("node:test");
const assert = require("node:assert/strict");
const { createServer } = require("../server");
const { buildChartData } = require("../public/chart");

async function withServer(adapter, run) {
  const server = createServer(adapter);
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  try {
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
}

async function post(baseUrl, path, body) {
  const response = await fetch(baseUrl + path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}

test("matched location is shown before confirmation and forecast is blocked", async () => {
  let forecastCalls = 0;
  const adapter = {
    geocode: async () => ({
      name: "Amsterdam",
      country: "Netherlands",
      admin1: "North Holland",
      latitude: 52.374,
      longitude: 4.8897,
    }),
    forecast: async () => {
      forecastCalls += 1;
      return {
        currentTemperature: 12.5,
        temperatureUnit: "°C",
        hourly: [{ time: "2026-12-24T21:00", temperature: 12.5 }],
      };
    },
  };

  await withServer(adapter, async baseUrl => {
    const lookup = await post(baseUrl, "/api/geocode", {
      city: "Amsterdam",
      country: "Netherlands",
    });
    assert.equal(lookup.status, 200);
    assert.equal(lookup.body.match.latitude, 52.374);
    assert.equal(lookup.body.match.longitude, 4.8897);
    assert.equal(forecastCalls, 0);

    const blocked = await post(baseUrl, "/api/forecast", { lookupId: lookup.body.lookupId });
    assert.equal(blocked.status, 403);
    assert.equal(forecastCalls, 0);

    const confirmed = await post(baseUrl, "/api/confirm", { lookupId: lookup.body.lookupId });
    assert.equal(confirmed.status, 200);
    const forecast = await post(baseUrl, "/api/forecast", { lookupId: lookup.body.lookupId });
    assert.equal(forecast.status, 200);
    assert.equal(forecastCalls, 1);
  });
});

test("confirming makes one forecast request with the confirmed coordinates", async () => {
  const calls = [];
  const adapter = {
    geocode: async () => ({
      name: "Paris",
      country: "France",
      latitude: 48.8566,
      longitude: 2.3522,
    }),
    forecast: async (latitude, longitude) => {
      calls.push([latitude, longitude]);
      return {
        currentTemperature: 8,
        temperatureUnit: "°C",
        hourly: [
          { time: "2026-12-24T10:00", temperature: 7 },
          { time: "2026-12-24T11:00", temperature: 8 },
        ],
      };
    },
  };

  await withServer(adapter, async baseUrl => {
    const lookup = await post(baseUrl, "/api/geocode", { city: "Paris", country: "France" });
    await post(baseUrl, "/api/confirm", { lookupId: lookup.body.lookupId });
    await post(baseUrl, "/api/forecast", { lookupId: lookup.body.lookupId });
    assert.deepEqual(calls, [[48.8566, 2.3522]]);
  });
});

test("rejection cancels the lookup and prevents forecast", async () => {
  let forecastCalls = 0;
  const adapter = {
    geocode: async () => ({ name: "Rome", country: "Italy", latitude: 41.9028, longitude: 12.4964 }),
    forecast: async () => {
      forecastCalls += 1;
      return { currentTemperature: 15, hourly: [{ time: "2026-12-24T10:00", temperature: 15 }] };
    },
  };

  await withServer(adapter, async baseUrl => {
    const lookup = await post(baseUrl, "/api/geocode", { city: "Rome", country: "Italy" });
    await post(baseUrl, "/api/cancel", { lookupId: lookup.body.lookupId });
    const forecast = await post(baseUrl, "/api/forecast", { lookupId: lookup.body.lookupId });
    assert.equal(forecast.status, 403);
    assert.equal(forecastCalls, 0);
  });
});

test("no match and API failures return handled states", async () => {
  await withServer({
    geocode: async () => null,
    forecast: async () => null,
  }, async baseUrl => {
    const noMatch = await post(baseUrl, "/api/geocode", { city: "Not A Place", country: "Nowhere" });
    assert.equal(noMatch.status, 404);
    assert.equal(noMatch.body.state, "no_match");
  });

  await withServer({
    geocode: async () => { throw new Error("Geocoding unavailable."); },
    forecast: async () => { throw new Error("Forecast unavailable."); },
  }, async baseUrl => {
    const geocodeError = await post(baseUrl, "/api/geocode", { city: "London", country: "UK" });
    assert.equal(geocodeError.status, 502);
    assert.match(geocodeError.body.error, /Geocoding unavailable/);
  });
});

test("forecast API failure returns an API error after confirmation", async () => {
  const adapter = {
    geocode: async () => ({ name: "Tokyo", country: "Japan", latitude: 35.6762, longitude: 139.6503 }),
    forecast: async () => { throw new Error("Forecast unavailable."); },
  };

  await withServer(adapter, async baseUrl => {
    const lookup = await post(baseUrl, "/api/geocode", { city: "Tokyo", country: "Japan" });
    await post(baseUrl, "/api/confirm", { lookupId: lookup.body.lookupId });
    const forecast = await post(baseUrl, "/api/forecast", { lookupId: lookup.body.lookupId });
    assert.equal(forecast.status, 502);
    assert.match(forecast.body.error, /Forecast unavailable/);
  });
});

test("malformed forecast data is treated as an API error", async () => {
  const adapter = {
    geocode: async () => ({ name: "Berlin", country: "Germany", latitude: 52.52, longitude: 13.405 }),
    forecast: async () => ({
      currentTemperature: 10,
      hourly: [{ time: "2026-12-24T10:00", temperature: "bad" }],
    }),
  };

  await withServer(adapter, async baseUrl => {
    const lookup = await post(baseUrl, "/api/geocode", { city: "Berlin", country: "Germany" });
    await post(baseUrl, "/api/confirm", { lookupId: lookup.body.lookupId });
    const forecast = await post(baseUrl, "/api/forecast", { lookupId: lookup.body.lookupId });
    assert.equal(forecast.status, 502);
    assert.match(forecast.body.error, /malformed hourly/);
  });
});

test("chart data is filtered and ordered by time", () => {
  const points = buildChartData([
    { time: "2026-12-24T12:00", temperature: 11 },
    { time: "invalid", temperature: "bad" },
    { time: "2026-12-24T10:00", temperature: 9 },
    { time: "2026-12-24T11:00", temperature: 10 },
  ]);

  assert.deepEqual(points, [
    { time: "2026-12-24T10:00", temperature: 9 },
    { time: "2026-12-24T11:00", temperature: 10 },
    { time: "2026-12-24T12:00", temperature: 11 },
  ]);
});
