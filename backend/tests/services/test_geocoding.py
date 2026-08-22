from decimal import Decimal
from unittest.mock import AsyncMock, MagicMock

import httpx
import pytest

from app.core.config import settings
from app.services.geocoding import GeocodeResult, GoogleMapsGeocoder, NullGeocoder, get_geocoder


@pytest.fixture
def mock_httpx_client():
    return AsyncMock(spec=httpx.AsyncClient)


async def test_successful_reverse_geocoding(mock_httpx_client):
    """1. Successful reverse geocoding with full address, ward, and district."""
    mock_response = MagicMock()
    mock_response.status_code = 200
    mock_response.json.return_value = {
        "status": "OK",
        "results": [
            {
                "formatted_address": "Indiranagar 100ft Road, Bengaluru, Karnataka, India",
                "address_components": [
                    {"long_name": "Indiranagar", "types": ["sublocality_level_1", "sublocality", "political"]},
                    {"long_name": "Bengaluru", "types": ["locality", "administrative_area_level_2", "political"]},
                    {"long_name": "Karnataka", "types": ["administrative_area_level_1", "political"]},
                ],
            }
        ],
    }
    mock_httpx_client.get.return_value = mock_response

    geocoder = GoogleMapsGeocoder(api_key="test-api-key", client=mock_httpx_client)
    res = await geocoder.reverse_geocode(latitude=Decimal("12.9716"), longitude=Decimal("77.5946"))

    assert res == GeocodeResult(
        address="Indiranagar 100ft Road, Bengaluru, Karnataka, India",
        ward="Indiranagar",
        district="Bengaluru",
        city="Bengaluru",
        state="Karnataka",
    )


async def test_correct_request_construction(mock_httpx_client):
    """2. Verify lat/lng & api key parameter formatting."""
    mock_response = MagicMock()
    mock_response.status_code = 200
    mock_response.json.return_value = {"status": "ZERO_RESULTS", "results": []}
    mock_httpx_client.get.return_value = mock_response

    geocoder = GoogleMapsGeocoder(api_key="my-secret-key", client=mock_httpx_client)
    await geocoder.reverse_geocode(latitude=Decimal("12.9000"), longitude=Decimal("77.6000"))

    mock_httpx_client.get.assert_called_once_with(
        "https://maps.googleapis.com/maps/api/geocode/json",
        params={"latlng": "12.9000,77.6000", "key": "my-secret-key"},
        timeout=5.0,
    )


async def test_missing_ward_component(mock_httpx_client):
    """5. Missing ward component returns ward=None while resolving address & district."""
    mock_response = MagicMock()
    mock_response.status_code = 200
    mock_response.json.return_value = {
        "status": "OK",
        "results": [
            {
                "formatted_address": "Bengaluru Rural, Karnataka",
                "address_components": [
                    {"long_name": "Bengaluru Rural", "types": ["administrative_area_level_2", "political"]},
                ],
            }
        ],
    }
    mock_httpx_client.get.return_value = mock_response

    geocoder = GoogleMapsGeocoder(api_key="test-key", client=mock_httpx_client)
    res = await geocoder.reverse_geocode(latitude=Decimal("12.9"), longitude=Decimal("77.6"))

    assert res.address == "Bengaluru Rural, Karnataka"
    assert res.ward is None
    assert res.district == "Bengaluru Rural"


async def test_missing_district_component(mock_httpx_client):
    """6. Missing district component returns district=None while resolving ward."""
    mock_response = MagicMock()
    mock_response.status_code = 200
    mock_response.json.return_value = {
        "status": "OK",
        "results": [
            {
                "formatted_address": "Ward 42, Unknown Region",
                "address_components": [
                    {"long_name": "Ward 42", "types": ["sublocality_level_1"]},
                ],
            }
        ],
    }
    mock_httpx_client.get.return_value = mock_response

    geocoder = GoogleMapsGeocoder(api_key="test-key", client=mock_httpx_client)
    res = await geocoder.reverse_geocode(latitude=Decimal("12.9"), longitude=Decimal("77.6"))

    assert res.address == "Ward 42, Unknown Region"
    assert res.ward == "Ward 42"
    assert res.district is None


async def test_invalid_coordinates(mock_httpx_client):
    """7. Out-of-bounds coordinates return null GeocodeResult without sending HTTP request."""
    geocoder = GoogleMapsGeocoder(api_key="test-key", client=mock_httpx_client)

    res_lat = await geocoder.reverse_geocode(latitude=Decimal("900.0"), longitude=Decimal("77.6"))
    assert res_lat == GeocodeResult(address=None, ward=None, district=None)

    res_lng = await geocoder.reverse_geocode(latitude=Decimal("12.9"), longitude=Decimal("-300.0"))
    assert res_lng == GeocodeResult(address=None, ward=None, district=None)

    mock_httpx_client.get.assert_not_called()


async def test_provider_timeout(mock_httpx_client):
    """8. Provider timeout returns null result gracefully."""
    mock_httpx_client.get.side_effect = httpx.TimeoutException("Connection timed out")

    geocoder = GoogleMapsGeocoder(api_key="test-key", client=mock_httpx_client)
    res = await geocoder.reverse_geocode(latitude=Decimal("12.9"), longitude=Decimal("77.6"))

    assert res == GeocodeResult(address=None, ward=None, district=None)


async def test_provider_http_500_failure(mock_httpx_client):
    """9. Provider HTTP 500 error returns null result gracefully."""
    mock_response = MagicMock()
    mock_response.status_code = 500
    mock_httpx_client.get.return_value = mock_response

    geocoder = GoogleMapsGeocoder(api_key="test-key", client=mock_httpx_client)
    res = await geocoder.reverse_geocode(latitude=Decimal("12.9"), longitude=Decimal("77.6"))

    assert res == GeocodeResult(address=None, ward=None, district=None)


async def test_provider_request_denied(mock_httpx_client):
    """9b. Provider status='REQUEST_DENIED' returns null result gracefully."""
    mock_response = MagicMock()
    mock_response.status_code = 200
    mock_response.json.return_value = {"status": "REQUEST_DENIED", "error_message": "The provided API key is invalid."}
    mock_httpx_client.get.return_value = mock_response

    geocoder = GoogleMapsGeocoder(api_key="invalid-key", client=mock_httpx_client)
    res = await geocoder.reverse_geocode(latitude=Decimal("12.9"), longitude=Decimal("77.6"))

    assert res == GeocodeResult(address=None, ward=None, district=None)


async def test_provider_rate_limiting_http_429(mock_httpx_client):
    """10. Provider HTTP 429 rate limit returns null result gracefully."""
    mock_response = MagicMock()
    mock_response.status_code = 429
    mock_httpx_client.get.return_value = mock_response

    geocoder = GoogleMapsGeocoder(api_key="test-key", client=mock_httpx_client)
    res = await geocoder.reverse_geocode(latitude=Decimal("12.9"), longitude=Decimal("77.6"))

    assert res == GeocodeResult(address=None, ward=None, district=None)


async def test_provider_over_query_limit(mock_httpx_client):
    """10b. Provider status='OVER_QUERY_LIMIT' returns null result gracefully."""
    mock_response = MagicMock()
    mock_response.status_code = 200
    mock_response.json.return_value = {"status": "OVER_QUERY_LIMIT"}
    mock_httpx_client.get.return_value = mock_response

    geocoder = GoogleMapsGeocoder(api_key="test-key", client=mock_httpx_client)
    res = await geocoder.reverse_geocode(latitude=Decimal("12.9"), longitude=Decimal("77.6"))

    assert res == GeocodeResult(address=None, ward=None, district=None)


async def test_malformed_provider_response(mock_httpx_client):
    """11. Malformed JSON / unexpected response structure returns null result gracefully."""
    mock_response = MagicMock()
    mock_response.status_code = 200
    mock_response.json.side_effect = ValueError("Invalid JSON string")
    mock_httpx_client.get.return_value = mock_response

    geocoder = GoogleMapsGeocoder(api_key="test-key", client=mock_httpx_client)
    res = await geocoder.reverse_geocode(latitude=Decimal("12.9"), longitude=Decimal("77.6"))

    assert res == GeocodeResult(address=None, ward=None, district=None)


async def test_provider_not_configured():
    """12 & 13. When geocoding_api_key is empty and provider is 'null', get_geocoder returns NullGeocoder."""
    original_key = settings.geocoding_api_key
    original_provider = settings.geocoding_provider
    try:
        settings.geocoding_api_key = ""
        settings.geocoding_provider = "null"

        geocoder = get_geocoder()
        assert isinstance(geocoder, NullGeocoder)

        res = await geocoder.reverse_geocode(latitude=Decimal("12.9"), longitude=Decimal("77.6"))
        assert res == GeocodeResult(address=None, ward=None, district=None)
    finally:
        settings.geocoding_api_key = original_key
        settings.geocoding_provider = original_provider


async def test_get_geocoder_returns_google_maps_geocoder():
    """Returns GoogleMapsGeocoder when settings.geocoding_api_key and provider='google' are set."""
    original_key = settings.geocoding_api_key
    original_provider = settings.geocoding_provider
    try:
        settings.geocoding_api_key = "test-secret-key"
        settings.geocoding_provider = "google"
        geocoder = get_geocoder()
        assert isinstance(geocoder, GoogleMapsGeocoder)
        assert geocoder.api_key == "test-secret-key"
    finally:
        settings.geocoding_api_key = original_key
        settings.geocoding_provider = original_provider
