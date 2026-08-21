import time
from typing import Any
import httpx

# WMO Weather interpretation codes mapping
WMO_CODE_MAP: dict[int, tuple[str, str]] = {
    0: ("Clear Sky", "☀️"),
    1: ("Mainly Clear", "🌤️"),
    2: ("Partly Cloudy", "🌤️"),
    3: ("Overcast", "☁️"),
    45: ("Foggy", "🌫️"),
    48: ("Depositing Rime Fog", "🌫️"),
    51: ("Light Drizzle", "🌧️"),
    53: ("Moderate Drizzle", "🌧️"),
    55: ("Dense Drizzle", "🌧️"),
    56: ("Freezing Drizzle", "🌧️"),
    57: ("Dense Freezing Drizzle", "🌧️"),
    61: ("Slight Rain", "🌧️"),
    63: ("Moderate Rain", "🌧️"),
    65: ("Heavy Rain", "🌧️"),
    66: ("Freezing Rain", "🌧️"),
    67: ("Heavy Freezing Rain", "🌧️"),
    71: ("Slight Snow", "❄️"),
    73: ("Moderate Snow", "❄️"),
    75: ("Heavy Snow", "❄️"),
    77: ("Snow Grains", "❄️"),
    80: ("Slight Rain Showers", "🌦️"),
    81: ("Moderate Rain Showers", "🌦️"),
    82: ("Violent Rain Showers", "🌦️"),
    85: ("Slight Snow Showers", "🌨️"),
    86: ("Heavy Snow Showers", "🌨️"),
    95: ("Thunderstorm", "⛈️"),
    96: ("Thunderstorm with Hail", "⛈️"),
    99: ("Heavy Thunderstorm", "⛈️"),
}

CACHE_TTL_SECONDS = 600  # 10 minutes

# Simple in-memory cache: (round_lat, round_lng) -> (timestamp, data_dict)
_weather_cache: dict[tuple[float, float], tuple[float, dict[str, Any]]] = {}


class WeatherService:
    """Weather service consuming Open-Meteo with 10-minute coordinate-rounded caching."""

    @staticmethod
    async def get_current_weather(latitude: float, longitude: float) -> dict[str, Any] | None:
        if not (-90.0 <= latitude <= 90.0) or not (-180.0 <= longitude <= 180.0):
            return None

        key = (round(latitude, 2), round(longitude, 2))
        now = time.time()

        # Check cache
        if key in _weather_cache:
            cached_time, cached_data = _weather_cache[key]
            if now - cached_time < CACHE_TTL_SECONDS:
                return cached_data

        url = "https://api.open-meteo.com/v1/forecast"
        params = {
            "latitude": round(latitude, 4),
            "longitude": round(longitude, 4),
            "current_weather": "true",
        }

        try:
            async with httpx.AsyncClient(timeout=3.0) as client:
                res = await client.get(url, params=params)
                if res.status_code != 200:
                    return None
                payload = res.json()
                current = payload.get("current_weather")
                if not current:
                    return None

                code = int(current.get("weathercode", 0))
                temp = float(current.get("temperature", 0.0))
                time_str = str(current.get("time", ""))

                cond_text, icon = WMO_CODE_MAP.get(code, ("Unknown", "🌡️"))

                result = {
                    "temperature": round(temp, 1),
                    "unit": "°C",
                    "condition": cond_text,
                    "icon": icon,
                    "weatherCode": code,
                    "observedAt": time_str,
                    "source": "open-meteo",
                }

                _weather_cache[key] = (now, result)
                return result
        except Exception:
            # Graceful fallback on HTTP error / timeout / unreachable network
            return None
