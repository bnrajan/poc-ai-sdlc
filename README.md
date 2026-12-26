# City weather

A chat-style weather lookup for cities around the world. Enter a city and
country, confirm the matching location, and see its current temperature and
an hourly temperature chart. Weather and location data come from
[Open-Meteo](https://open-meteo.com/).

## How it works

The browser sends the city and country to the Node.js server, which invokes a
Python service to search Open-Meteo's geocoding API. The app displays the
matching location and coordinates for confirmation. Once confirmed, the
service requests the current temperature and two days of hourly temperatures
from Open-Meteo's forecast API. Temperatures are shown in Celsius.

## Stack

- Node.js HTTP server (`server.js`) and weather adapter (`lib/weather-adapter.js`)
- Python 3 standard library for geocoding and forecast requests (`weather_service.py`)
- HTML, CSS, and vanilla JavaScript frontend with a custom SVG chart (`public/`)
- Node.js test runner and Playwright for browser tests (`test/`)

## Setup and run

Requirements: Node.js 18 or later, Python 3, and an internet connection to
reach Open-Meteo. The server uses `python3` by default.

```sh
npm ci
npm start
```

Open <http://localhost:3000>. Set `PORT` to use a different port, or `PYTHON`
to select a different Python executable, for example:

```sh
PORT=8080 PYTHON=python3 npm start
```

## Using the app

1. Enter a city and country and select **Look up**.
2. Check the proposed location and coordinates. Select **Confirm location**
   to retrieve the forecast, or **Choose another** to reject it and try again.
3. View the current temperature and hourly chart. Repeat the lookup for
   another location.

For example, enter `Vienna` and `Austria`, then confirm the match to see
Vienna's weather. You can also try `Chennai` and `India`. If no location
matches, check the spelling or try a more specific city or country.

## Development and tests

The main request flow is in `server.js`, `lib/weather-adapter.js`, and
`weather_service.py`; the interface and chart are in `public/app.js` and
`public/chart.js`. Tests are in `test/`.

Install the Playwright Chromium browser before running the full test suite:

```sh
npm ci
npx playwright install chromium
npm test
```

Run only the browser test with `npm run test:browser`. Browser tests use
mocked weather responses rather than calling Open-Meteo.
