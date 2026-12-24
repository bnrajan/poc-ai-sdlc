# Plan: City weather lookup and chart

## Goal and scope

Implement issue #2 as a chat-style Node.js application. A user enters a city and country, Python resolves the location through the Open-Meteo Geocoding API, and the application displays the matched location and coordinates for confirmation. Only a confirmed match may trigger an Open-Meteo Forecast API request for current and hourly temperature. The confirmed forecast is displayed as an hourly temperature chart.

The implementation must cover:
- City and country text input.
- A chat-style conversation flow.
- Location lookup and coordinate display.
- Explicit confirmation before any forecast request.
- Current and hourly temperature output.
- An hourly temperature chart.
- Loading, no-match, and API-error states.
- Behavior tests using mocked API responses.

This plan does not change application code or tests.

## Relevant repository state

The repository is currently a minimal proof of concept:
- `README.md` identifies the project as a POC and contains no application architecture.
- `.github/copilot-instructions.md` says the implementation and technology stack are not established.
- No Node.js application, Python package, test runner, dependency manifest, or existing UI/chart conventions are present.

There is therefore no existing implementation to extend or pattern to preserve.

## Proposed design

### 1. Establish a minimal Node.js application structure

Create the smallest runnable Node.js application appropriate to the chosen framework, with server-side handling for Open-Meteo requests where appropriate. Keep the UI and request orchestration separate enough to test the confirmation and state transitions independently.

Add Python integration for Open-Meteo. Python should handle the Geocoding and Forecast API calls or provide a clearly defined service boundary invoked by Node.js.

The implementation PR should include only the dependencies required for the selected HTTP/UI/chart approach.

### 2. Implement the location lookup flow

1. Present a chat-style prompt for city and country.
2. Parse or preserve the city and country inputs for a geocoding request.
3. Enter a loading state while Python calls the Open-Meteo Geocoding API.
4. Use the returned location name and latitude/longitude as the matched location.
5. Render a confirmation message that shows the match and coordinates.
6. Render a clear confirmation or rejection action.
7. Do not call the Forecast API until confirmation is received.

Geocoding should request the API fields needed for display and should construct the URL safely from user input.

If the API returns more than one plausible match, the implementation may need to present the set as a disambiguation step before confirmation. This is a genuine decision to resolve during implementation because the issue specifies a "matched location" but not ranking or selection behavior.

### 3. Implement forecast retrieval

After confirmation, enter a loading state and have Python call the Open-Meteo Forecast API using the confirmed latitude and longitude.

Request the current temperature and hourly temperature with matching time values. Preserve the API timezone or return the relevant time and temperature arrays consistently so the chart does not show mismatched labels.

Only start forecast rendering after all required response fields are validated. If current or hourly temperature data is missing or malformed, handle it as an API error rather than rendering partial or misleading data.

### 4. Render the weather result

Add an hourly temperature chart with:
- Hour/time on the x-axis.
- Temperature on the y-axis.
- A label or unit that matches the API's requested temperature unit.
- A chart region that remains usable at normal desktop and narrow viewport widths.

Also show the current temperature beside or below the confirmation/result message.

### 5. Define the user-visible states

Implement and test the following states:
- **Input:** the user can enter city and country.
- **Loading location:** lookup is in progress.
- **Matched:** location name and coordinates are shown, awaiting confirmation.
- **Loading forecast:** forecast lookup is in progress after confirmation.
- **Success:** current temperature and hourly chart are shown.
- **No match:** the geocoding response has no usable location.
- **API error:** geocoding or forecast requests fail or return invalid data.
- **Confirmation rejection:** the user declines the location and can enter another city/country.

Disable or guard repeated submission during loading to prevent duplicate requests and duplicate confirmation actions.

## Implementation steps

1. Select a minimal Node.js web framework and test setup.
2. Select a chart library or native charting approach that is compatible with the selected framework.
3. Create the application entry point and chat-style page structure.
4. Define a small Python weather service for Geocoding and Forecast API calls.
5. Add an integration boundary that Node.js calls, with explicit JSON request and response shapes.
6. Add geocoding request handling and normalize successful/missing/error responses.
7. Add the confirmation gate and ensure forecast code is unreachable until confirmation.
8. Add forecast request handling and normalize current/hourly temperatures and times.
9. Render the confirmation card, current weather, and hourly chart.
10. Add loading, no-match, rejection, and API-error UI behavior.
11. Add focused mocked tests for lookup, confirmation, forecast, chart data, and error paths.
12. Run the relevant test, build, and lint commands available in the repository.

## Tests

Use mocked Open-Meteo responses rather than live API calls for automated tests.

Cover at least:
- A valid city/country lookup returns and displays the matched location and latitude/longitude.
- The forecast request is not made before confirmation.
- Confirming a matched location makes exactly one forecast request with the confirmed coordinates.
- Rejecting or changing the match returns to the input state without requesting forecast data.
- Hourly temperature data produces chart points ordered by time with the correct temperature values.
- Current temperature is rendered from the confirmed forecast response.
- Geocoding returns no results and produces the no-match state.
- Geocoding API failure produces the API-error state.
- Forecast API failure produces the API-error state.
- Loading states appear while location or forecast requests are pending.
- Malformed or missing forecast fields are handled as errors.

Test the Node/Python boundary with fixture data in both directions. If HTTP or child-process integration is used, isolate it behind a small adapter so its behavior can be tested without live network access.

## Validation

Run the smallest relevant test command after implementation, then the repository's available lint/build commands if present. Manually verify:
- No forecast request occurs before confirmation.
- Coordinates and location are visible before the forecast is requested.
- Loading, no-match, and error states are understandable.
- Hourly time and temperature labels match the API response.
- The chart remains usable at a narrow viewport.

The repository is not currently configured with these tools, so exact commands will depend on the framework and package setup chosen in the implementation.

## Assumptions and unresolved decisions

- The issue allows for any Node.js web framework and does not specify a chart library.
- The issue does not specify the Python execution model; Node may spawn Python or communicate through an HTTP/service boundary.
- The issue does not specify whether hourly temperatures use Celsius or Fahrenheit. Celsius is a reasonable default, but the implementation should explicitly request and label a unit.
- The issue does not define the disambiguation behavior when geocoding returns multiple matches.
- The issue does not require a persistent database or account system.
- The issue does not define browser support or deployment infrastructure.

These choices should be kept local and documented in the implementation PR; they should not expand the feature beyond the issue requirements.

