const test = require("node:test");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { createServer } = require("../server");

const locations = {
  Vienna: {
    name: "Vienna",
    admin1: "Vienna",
    country: "Austria",
    latitude: 48.2082,
    longitude: 16.3738,
  },
  Chennai: {
    name: "Chennai",
    admin1: "Tamil Nadu",
    country: "India",
    latitude: 13.0827,
    longitude: 80.2707,
  },
};

const forecasts = {
  "48.2082,16.3738": {
    currentTemperature: 16.2,
    temperatureUnit: "°C",
    hourly: [
      { time: "2026-12-24T10:00", temperature: 15 },
      { time: "2026-12-24T11:00", temperature: 16.2 },
    ],
  },
  "13.0827,80.2707": {
    currentTemperature: 28.7,
    temperatureUnit: "°C",
    hourly: [
      { time: "2026-12-24T10:00", temperature: 28 },
      { time: "2026-12-24T11:00", temperature: 28.7 },
    ],
  },
};

test("browser can look up and confirm multiple cities using mocked Open-Meteo responses", async () => {
  const forecastCalls = [];
  const adapter = {
    geocode: async (city, country) => locations[city]?.country === country ? locations[city] : null,
    forecast: async (latitude, longitude) => {
      forecastCalls.push([latitude, longitude]);
      return forecasts[`${latitude},${longitude}`];
    },
  };
  const server = createServer(adapter);
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  let browser;

  try {
    const launchOptions = { headless: true };
    if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH) {
      launchOptions.executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
    }
    browser = await chromium.launch(launchOptions);
    const page = await browser.newPage();
    await page.goto(baseUrl);

    await page.getByLabel("City").fill("Vienna");
    await page.getByLabel("Country").fill("India");
    await page.getByRole("button", { name: "Look up" }).click();
    await page.getByText("No matching location was found. Try a more specific city or country.").waitFor();
    assert.equal(await page.locator(".location-card").count(), 0);
    assert.equal(forecastCalls.length, 0);

    for (const [city, country, temperature, coordinates] of [
      ["Vienna", "Austria", "16.2°C", [48.2082, 16.3738]],
      ["Chennai", "India", "28.7°C", [13.0827, 80.2707]],
    ]) {
      await page.getByLabel("City").fill(city);
      await page.getByLabel("Country").fill(country);
      await page.getByRole("button", { name: "Look up" }).click();

      const locationCard = page.locator(".location-card").filter({ hasText: city }).last();
      await locationCard.getByText(city, { exact: false }).waitFor();
      await locationCard.getByText(`Latitude ${coordinates[0].toFixed(4)}, Longitude ${coordinates[1].toFixed(4)}`).waitFor();
      assert.equal(await page.getByText(/Current temperature:/).count(), forecastCalls.length);
      assert.equal(forecastCalls.length, city === "Vienna" ? 0 : 1);

      await locationCard.getByRole("button", { name: "Confirm location" }).click();
      const forecastCard = page.locator(".chart-card").last();
      await forecastCard.getByRole("heading", { name: `Current temperature: ${temperature}` }).waitFor();
      await forecastCard.getByRole("img", { name: "Hourly temperature chart" }).waitFor();
      assert.deepEqual(forecastCalls.at(-1), coordinates);
    }

    assert.deepEqual(forecastCalls, [
      [48.2082, 16.3738],
      [13.0827, 80.2707],
    ]);
  } finally {
    await browser?.close();
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});
