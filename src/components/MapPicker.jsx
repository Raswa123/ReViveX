
import { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const DEFAULT_CENTER = [20.5937, 78.9629];

const C = {
  olive: "#737942",
  cream: "#F6F0E3",
  burgundy: "#702D3B",
  dark: "#343525",
};

async function reverseGeocode(latitude, longitude) {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`,
    {
      headers: {
        "Accept-Language": "en",
      },
    }
  );

  if (!response.ok) {
    throw new Error("Unable to find the address for this location.");
  }

  const data = await response.json();
  return data.display_name || `${latitude}, ${longitude}`;
}

// Handles clicks without changing the map zoom.
function MapClickHandler({ onSelect }) {
  useMapEvents({
    click(event) {
      onSelect({
        latitude: event.latlng.lat,
        longitude: event.latlng.lng,
      });
    },
  });

  return null;
}

// Only moves and zooms when a search/current-location command is issued.
function MapViewController({ command }) {
  const map = useMap();

  useEffect(() => {
    if (command?.position) {
      map.flyTo(command.position, command.zoom || 14, {
        duration: 0.6,
      });
    }
  }, [command, map]);

  return null;
}

export default function MapPicker({
  value,
  onChange,
  title = "Pickup Location",
}) {
  const [search, setSearch] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [viewCommand, setViewCommand] = useState(null);
  const [confirmed, setConfirmed] = useState(
    Boolean(value?.address && value?.latitude !== "" && value?.longitude !== "")
  );

  const latitude = Number(value?.latitude);
  const longitude = Number(value?.longitude);

  const hasCoordinates =
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    value?.latitude !== "" &&
    value?.longitude !== "" &&
    value?.latitude != null &&
    value?.longitude != null;

  const initialPosition = hasCoordinates
    ? [latitude, longitude]
    : null;

  const [mapPoint, setMapPoint] = useState(initialPosition);

  useEffect(() => {
    if (hasCoordinates) {
      setMapPoint([latitude, longitude]);
    }

    setConfirmed(
      Boolean(
        value?.address &&
        hasCoordinates &&
        value?.latitude != null &&
        value?.longitude != null
      )
    );
  }, [hasCoordinates, latitude, longitude, value?.address, value?.latitude, value?.longitude]);

  function selectPoint(point) {
    setMapPoint([point.latitude, point.longitude]);
    setConfirmed(false);

    // Do not retain an old address after selecting a different map point.
    onChange({
      ...value,
      latitude: point.latitude,
      longitude: point.longitude,
      address: "",
    });

    setError("");
  }

  async function searchLocation(event) {
    event.preventDefault();

    if (!search.trim()) {
      setError("Enter a place or address to search.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setResults([]);

      const params = new URLSearchParams({
        q: search.trim(),
        limit: "5",
        lang: "en",
      });

      const response = await fetch(
        `https://photon.komoot.io/api/?${params}`
      );

      if (!response.ok) {
        throw new Error("Location search is temporarily unavailable.");
      }

      const data = await response.json();

      const locations = (data.features || []).map((feature) => {
        const [lon, lat] = feature.geometry.coordinates;
        const properties = feature.properties || {};

        const address = [
          properties.name,
          properties.street,
          properties.district,
          properties.city,
          properties.state,
          properties.postcode,
          properties.country,
        ]
          .filter((item, index, array) => item && array.indexOf(item) === index)
          .join(", ");

        return {
          latitude: Number(lat),
          longitude: Number(lon),
          address,
        };
      });

      if (!locations.length) {
        throw new Error("No matching location found. Try another search.");
      }

      setResults(locations);
    } catch (err) {
      setError(err.message || "Unable to search for this location.");
    } finally {
      setLoading(false);
    }
  }

  function chooseSearchResult(result) {
    const point = [
      result.latitude,
      result.longitude,
    ];

    setMapPoint(point);
    setSearch(result.address);
    setResults([]);
    setError("");
    setConfirmed(true);

    onChange({
      ...value,
      latitude: result.latitude,
      longitude: result.longitude,
      address: result.address,
    });

    setViewCommand({
      position: point,
      zoom: 14,
    });
  }

  async function useCurrentLocation() {
    if (!navigator.geolocation) {
      setError("Your browser does not support location access.");
      return;
    }

    setLoading(true);
    setError("");
    setResults([]);

    navigator.geolocation.getCurrentPosition(
      async (result) => {
        try {
          const point = {
            latitude: result.coords.latitude,
            longitude: result.coords.longitude,
          };

          const address = await reverseGeocode(
            point.latitude,
            point.longitude
          );

          const position = [
            point.latitude,
            point.longitude,
          ];

          setMapPoint(position);
          setSearch(address);

          onChange({
            ...value,
            ...point,
            address,
          });

          setConfirmed(true);
          setViewCommand({
            position,
            zoom: 14,
          });
        } catch (err) {
          setError(err.message);
        } finally {
          setLoading(false);
        }
      },
      () => {
        setError(
          "Location permission denied. Please search or select a point on the map."
        );
        setLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
      }
    );
  }

  async function confirmMapPoint() {
    if (!mapPoint) {
      setError("Please select a point on the map first.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const address = await reverseGeocode(
        mapPoint[0],
        mapPoint[1]
      );

      onChange({
        ...value,
        latitude: mapPoint[0],
        longitude: mapPoint[1],
        address,
      });

      setConfirmed(true);
      setSearch(address);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function changeLocation() {
    setConfirmed(false);
    setError("");
    setSearch("");

    onChange({
      ...value,
      address: "",
    });
  }

  return (
    <div className="border rounded-4 p-3 bg-white">
      <h6 className="fw-bold mb-3" style={{ color: C.dark }}>
        <i
          className="bi bi-geo-alt-fill me-2"
          style={{ color: C.olive }}
        />
        {title}
      </h6>

      <form
        onSubmit={searchLocation}
        className="d-flex flex-column flex-sm-row gap-2 mb-2"
      >
        <input
          type="text"
          className="form-control"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setResults([]);
          }}
          placeholder="Search area, landmark or address"
        />

        <button
          type="submit"
          className="btn text-white flex-shrink-0"
          style={{ background: C.olive }}
          disabled={loading}
        >
          {loading ? "Searching..." : "Search"}
        </button>
      </form>

      {results.length > 0 && (
        <div className="list-group mb-3">
          {results.map((result, index) => (
            <button
              type="button"
              key={`${result.latitude}-${result.longitude}-${index}`}
              className="list-group-item list-group-item-action small text-start"
              onClick={() => chooseSearchResult(result)}
            >
              <i
                className="bi bi-geo-alt me-2"
                style={{ color: C.olive }}
              />
              {result.address || "Unnamed location"}
            </button>
          ))}
        </div>
      )}

      <button
        type="button"
        className="btn btn-sm btn-outline-secondary mb-3"
        onClick={useCurrentLocation}
        disabled={loading}
      >
        <i className="bi bi-crosshair me-2" />
        Use my current location
      </button>

      {error && (
        <div className="alert alert-warning py-2 small">
          {error}
        </div>
      )}

      <div
        className="overflow-hidden rounded-3"
        style={{ height: 330, width: "100%" }}
      >
        <MapContainer
          center={mapPoint || DEFAULT_CENTER}
          zoom={mapPoint ? 13 : 5}
          scrollWheelZoom={true}
          style={{ height: "100%", width: "100%" }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapClickHandler onSelect={selectPoint} />
          <MapViewController command={viewCommand} />

          {mapPoint && <Marker position={mapPoint} />}
        </MapContainer>
      </div>

      <p className="small text-secondary mt-2 mb-2">
        <i className="bi bi-info-circle me-1" />
        Search for an address or click directly on the map to select your
        pickup location.
      </p>

      {mapPoint && (
        <div className="d-flex flex-wrap gap-2">
          <button
            type="button"
            className={`btn btn-sm ${confirmed ? "btn-outline-success" : "text-white"}`}
            style={confirmed ? undefined : { background: C.burgundy }}
            onClick={confirmMapPoint}
            disabled={loading || confirmed}
          >
            {loading
              ? "Finding address..."
              : confirmed
                ? "Location confirmed"
                : "Confirm selected map point"}
          </button>

          {confirmed && (
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              onClick={changeLocation}
              disabled={loading}
            >
              <i className="bi bi-pencil me-1" />
              Change location
            </button>
          )}
        </div>
      )}

      {value?.address && (
        <div
          className="rounded-3 p-3 mt-3"
          style={{ background: C.cream }}
        >
          <strong className="small">Selected address</strong>

          <p className="small mb-2 mt-1">
            {value.address}
          </p>

          {hasCoordinates && (
            <small className="text-secondary">
              Latitude: {latitude.toFixed(6)} · Longitude:{" "}
              {longitude.toFixed(6)}
            </small>
          )}
        </div>
      )}
    </div>
  );
}
