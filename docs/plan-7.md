# Plan for Issue #7: Validate City and Country Combination

## Goal and Scope

**Goal:**
Ensure that when a user enters a city and country combination, the application validates that the combination exists. If not, display an error message indicating the city/country may be invalid and prompt the user to try again.

**Scope:**
- Only validate city and country combinations at the point of user input.
- Do not expand to additional location fields or external data sources beyond current usage.

## Relevant Architecture and Files

- **server.js**: Handles API endpoints for geocoding, confirmation, and forecast. Calls `WeatherAdapter.geocode(city, country)` and returns a 404 with `{ state: "no_match", error: ... }` if no match is found.
- **lib/weather-adapter.js**: Invokes the Python geocoding service.
- **weather_service.py**: Calls Open-Meteo geocoding API, matches city/country, and returns the best match or `None`.
- **public/app.js**: Handles form submission, calls `/api/geocode`, and displays error messages if no match is found.
- **test/weather.test.js** and **test/browser.test.js**: Contain tests for geocoding, error handling, and UI flows.

## Proposed Design and Implementation Steps

1. **Backend Validation**
   - The backend already validates city/country via the `/api/geocode` endpoint.
   - If no match is found, a 404 with a clear error message is returned.
   - No backend changes are required unless error messaging needs refinement.

2. **Frontend Handling**
   - The frontend (`public/app.js`) already displays an error message if the backend returns a 404 with `state: "no_match"`.
   - Ensure the error message is clear: "No matching location was found. Try a more specific city or country."
   - Optionally, review UI/UX to ensure the error is prominent and user-friendly.

3. **Testing**
   - Existing tests in `test/weather.test.js` and `test/browser.test.js` cover cases where no match is found and error messages are shown.
   - Add or refine tests if error message wording or UI changes.

## Focused Tests and Validation

- **Unit tests**: Ensure backend returns correct error for invalid city/country.
- **Integration/UI tests**: Ensure the frontend displays the error message and prompts the user to try again.
- **Manual validation**: Try various invalid city/country combinations to confirm correct behavior.

## Assumptions, Risks, and Unanswered Questions

- **Assumptions**:
  - Open-Meteo geocoding API remains stable and returns expected results.
  - Users will enter city and country in English or supported formats.
- **Risks**:
  - Geocoding API may not recognize some valid city/country pairs due to data limitations.
  - Error messages may not be sufficiently clear for all users.
- **Unanswered Questions**:
  - Should the error message suggest alternative actions (e.g., check spelling, try a nearby city)?
  - Is there a need to support non-English city/country names?

---

**Summary:**
The current implementation already validates city and country combinations and displays an error if invalid. Review and refine error messaging and UI as needed. Ensure tests cover all relevant cases.
