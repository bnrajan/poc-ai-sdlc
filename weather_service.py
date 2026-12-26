import json
import sys
import urllib.parse
import urllib.request


GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search"
FORECAST_URL = "https://api.open-meteo.com/v1/forecast"


def read_payload():
    return json.loads(sys.stdin.read())


def get_json(url):
    request = urllib.request.Request(url, headers={"User-Agent": "poc-ai-sdlc-weather/1.0"})
    with urllib.request.urlopen(request, timeout=15) as response:
        if response.status != 200:
            raise RuntimeError("Open-Meteo returned HTTP " + str(response.status))
        return json.loads(response.read().decode("utf-8"))


def geocode(city, country):
    query = urllib.parse.urlencode({
        "name": city,
        "count": 10,
        "language": "en",
        "format": "json",
    })
    data = get_json(GEOCODING_URL + "?" + query)
    results = data.get("results") or []
    country_key = (country or "").strip().casefold()

    match = None
    if country_key:
        for result in results:
            result_country = str(result.get("country") or "").casefold()
            country_code = str(result.get("country_code") or "").casefold()
            if country_key in (result_country, country_code):
                match = result
                break
    if not country_key and results:
        match = results[0]

    if not match:
        return None

    return {
        "name": match.get("name"),
        "country": match.get("country") or country,
        "admin1": match.get("admin1"),
        "latitude": match.get("latitude"),
        "longitude": match.get("longitude"),
    }


def forecast(latitude, longitude):
    if latitude is None or longitude is None:
        raise ValueError("Confirmed latitude and longitude are required")

    query = urllib.parse.urlencode({
        "latitude": latitude,
        "longitude": longitude,
        "current": "temperature_2m",
        "hourly": "temperature_2m",
        "temperature_unit": "celsius",
        "timezone": "auto",
        "forecast_days": 2,
    })
    data = get_json(FORECAST_URL + "?" + query)
    current = data.get("current") or {}
    hourly = data.get("hourly") or {}
    times = hourly.get("time")
    temperatures = hourly.get("temperature_2m")
    current_temperature = current.get("temperature_2m")

    if current_temperature is None:
        raise ValueError("Forecast response missing current temperature")
    if not isinstance(times, list) or not isinstance(temperatures, list):
        raise ValueError("Forecast response missing hourly temperature data")
    if len(times) != len(temperatures):
        raise ValueError("Forecast hourly times and temperatures do not align")
    if any(not isinstance(time, str) for time in times):
        raise ValueError("Forecast response has invalid hourly times")
    if any(not isinstance(temperature, (int, float)) for temperature in temperatures):
        raise ValueError("Forecast response has invalid temperatures")

    return {
        "currentTemperature": current_temperature,
        "temperatureUnit": "°C",
        "timezone": data.get("timezone"),
        "hourly": [
            {"time": time, "temperature": temperature}
            for time, temperature in zip(times, temperatures)
        ],
    }


def main():
    action = sys.argv[1] if len(sys.argv) > 1 else ""
    payload = read_payload()
    if action == "geocode":
        result = geocode(payload["city"], payload.get("country", ""))
    elif action == "forecast":
        result = forecast(payload["latitude"], payload["longitude"])
    else:
        raise ValueError("Unknown weather service action")
    print(json.dumps(result))


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
