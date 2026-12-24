# poc-ai-sdlc

A minimal Node.js chat UI for looking up a city and country with Open-Meteo.
The Node server invokes a small Python service for geocoding and forecast requests.

## Run

```sh
npm start
```

Open `http://localhost:3000`.

## Test

```sh
npm ci
npx playwright install chromium
npm test
```
