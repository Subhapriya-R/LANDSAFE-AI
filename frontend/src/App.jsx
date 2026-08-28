import { useEffect, useMemo, useState } from "react";

import {
  MapContainer,
  TileLayer,
  Circle,
  Marker,
  Popup,
  useMap,
} from "react-leaflet";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./App.css";

import {
  getDashboardData,
  getSensorData,
  getRiskData,
  getApiStatus,
} from "./services/api";

/* =========================================================
   LANDSAFE AI
   ========================================================= */

/* Fix Leaflet marker icons */
delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

/* =========================================================
   LOCATION DATA
   ========================================================= */

const locations = {
  Munnar: {
    name: "Munnar",
    district: "Idukki, Kerala",
    lat: 10.0889,
    lng: 77.0595,
    risk: 61,
    rainfall: 88,
    soilMoisture: 33,
    groundMovement: 36,
    temperature: 21.2,
  },

  Wayanad: {
    name: "Wayanad",
    district: "Kerala",
    lat: 11.6854,
    lng: 76.132,
    risk: 48,
    rainfall: 72,
    soilMoisture: 41,
    groundMovement: 27,
    temperature: 23.1,
  },

  Idukki: {
    name: "Idukki",
    district: "Kerala",
    lat: 9.9189,
    lng: 77.1025,
    risk: 56,
    rainfall: 79,
    soilMoisture: 39,
    groundMovement: 31,
    temperature: 22.4,
  },
};

/* =========================================================
   MAP CENTER COMPONENT
   ========================================================= */

function MapCenter({ latitude, longitude }) {
  const map = useMap();

  useEffect(() => {
    if (
      typeof latitude === "number" &&
      typeof longitude === "number"
    ) {
      map.setView([latitude, longitude], 12);
    }
  }, [latitude, longitude, map]);

  return null;
}

/* =========================================================
   HELPER FUNCTIONS
   ========================================================= */

function getValue(source, keys, fallback = 0) {
  if (!source) return fallback;

  for (const key of keys) {
    if (
      source[key] !== undefined &&
      source[key] !== null &&
      source[key] !== ""
    ) {
      const value = Number(source[key]);

      if (!Number.isNaN(value)) {
        return value;
      }
    }
  }

  return fallback;
}

function getRiskLevel(value) {
  const risk = Number(value) || 0;

  if (risk >= 75) return "HIGH";
  if (risk >= 50) return "MODERATE";
  return "LOW";
}

function getRiskClass(value) {
  const level = getRiskLevel(value);

  if (level === "HIGH") return "risk-high";
  if (level === "MODERATE") return "risk-moderate";

  return "risk-low";
}

/* =========================================================
   APP
   ========================================================= */

export default function App() {
  const [selectedLocation, setSelectedLocation] =
    useState("Munnar");

  /*
   * API state
   */
  const [dashboardData, setDashboardData] = useState(null);
  const [sensorData, setSensorData] = useState(null);
  const [riskData, setRiskData] = useState(null);
  const [apiStatus, setApiStatus] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [lastUpdated, setLastUpdated] = useState(new Date());

  /* =======================================================
     LOAD BACKEND DATA
     ======================================================= */

  const loadData = async () => {
    setLoading(true);
    setError("");

    try {
      const locationName = `${selectedLocation}, Kerala`;

      const results = await Promise.allSettled([
        getDashboardData(locationName),
        getSensorData(locationName),
        getRiskData(locationName),
        getApiStatus(),
      ]);

      const [
        dashboardResult,
        sensorResult,
        riskResult,
        statusResult,
      ] = results;

      if (dashboardResult.status === "fulfilled") {
        setDashboardData(dashboardResult.value);
      }

      if (sensorResult.status === "fulfilled") {
        setSensorData(sensorResult.value);
      }

      if (riskResult.status === "fulfilled") {
        setRiskData(riskResult.value);
      }

      if (statusResult.status === "fulfilled") {
        setApiStatus(statusResult.value);
      }

      const allFailed = results.every(
        (result) => result.status === "rejected"
      );

      if (allFailed) {
        throw new Error("Backend is not responding");
      }

      setLastUpdated(new Date());
    } catch (err) {
      console.error("API error:", err);

      setError(
        err?.message ||
          "Unable to connect to the LANDSAFE AI backend"
      );
    } finally {
      setLoading(false);
    }
  };

  /* Load whenever location changes */
  useEffect(() => {
  loadData();

  const interval = setInterval(() => {
    loadData();
  }, 5000);

  return () => {
    clearInterval(interval);
  };
}, [selectedLocation]);

  /* =======================================================
     NORMALIZED DATA
     ======================================================= */

  const fallbackLocation =
    locations[selectedLocation] || locations.Munnar;

  const normalizedSensorData = useMemo(() => {
    const source =
      sensorData?.data ||
      sensorData?.sensors ||
      sensorData ||
      {};

    return {
      rainfall: getValue(
        source,
        ["rainfall", "rainfallIntensity", "rainFall"],
        fallbackLocation.rainfall
      ),

      soilMoisture: getValue(
        source,
        ["soilMoisture", "soil_moisture", "soil"],
        fallbackLocation.soilMoisture
      ),

      groundMovement: getValue(
        source,
        [
          "groundMovement",
          "ground_movement",
          "groundMotion",
          "movement",
        ],
        fallbackLocation.groundMovement
      ),

      temperature: getValue(
        source,
        ["temperature", "temp"],
        fallbackLocation.temperature
      ),
    };
  }, [sensorData, fallbackLocation]);

  const normalizedRisk = useMemo(() => {
    const source =
      riskData?.data ||
      riskData?.risk ||
      riskData ||
      {};

    return getValue(
      source,
      [
        "risk",
        "riskScore",
        "risk_score",
        "riskLevel",
        "score",
      ],
      fallbackLocation.risk
    );
  }, [riskData, fallbackLocation]);

  const location = {
    ...fallbackLocation,

    lat: getValue(
      dashboardData,
      ["latitude", "lat"],
      fallbackLocation.lat
    ),

    lng: getValue(
      dashboardData,
      ["longitude", "lng", "lon"],
      fallbackLocation.lng
    ),
  };

  const riskLevel = getRiskLevel(normalizedRisk);

  /* =======================================================
     DASHBOARD STATUS
     ======================================================= */

  const backendOnline = apiStatus !== null;

  /* =======================================================
     RENDER
     ======================================================= */

  return (
    <div className="landsafe-app">
      {/* =================================================
          HEADER
      ================================================= */}

      <header className="landsafe-header">
        <div>
          <h1>LANDSAFE AI</h1>

          <p>
            Intelligent Landslide Monitoring &amp; Risk
            Assessment
          </p>
        </div>

        <div className="header-status">
          <span
            className={`status-dot ${
              backendOnline ? "online" : "offline"
            }`}
          />

          <span>
            {backendOnline
              ? "SYSTEM ONLINE"
              : "SYSTEM OFFLINE"}
          </span>
        </div>
      </header>

      {/* =================================================
          LOCATION BAR
      ================================================= */}

      <section className="location-bar">
        <div>
          <strong>Monitoring Location</strong>

          <span>
            {location.name}, {location.district}
          </span>
        </div>

        <select
          value={selectedLocation}
          onChange={(event) =>
            setSelectedLocation(event.target.value)
          }
        >
          {Object.keys(locations).map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={loadData}
          disabled={loading}
        >
          {loading ? "UPDATING..." : "REFRESH DATA"}
        </button>
      </section>

      {/* =================================================
          ERROR
      ================================================= */}

      {error && (
        <div className="error-banner">
          <strong>Backend connection warning:</strong>{" "}
          {error}
        </div>
      )}

      {/* =================================================
          LOADING
      ================================================= */}

      {loading && (
        <div className="loading-banner">
          Loading LANDSAFE AI monitoring data...
        </div>
      )}

      {/* =================================================
          MAIN CONTENT
      ================================================= */}

      <main className="dashboard">
        {/* =================================================
            TOP CARDS
        ================================================= */}

        <section className="metrics-grid">
          <div className="metric-card">
            <span className="metric-label">
              LANDSLIDE RISK
            </span>

            <strong
              className={`metric-value ${getRiskClass(
                normalizedRisk
              )}`}
            >
              {Math.round(normalizedRisk)}
            </strong>

            <span className="metric-unit">
              / 100
            </span>

            <div className={getRiskClass(normalizedRisk)}>
              {riskLevel}
            </div>
          </div>

          <div className="metric-card">
            <span className="metric-label">
              RAINFALL
            </span>

            <strong className="metric-value">
              {normalizedSensorData.rainfall}
            </strong>

            <span className="metric-unit">%</span>
          </div>

          <div className="metric-card">
            <span className="metric-label">
              SOIL MOISTURE
            </span>

            <strong className="metric-value">
              {normalizedSensorData.soilMoisture}
            </strong>

            <span className="metric-unit">%</span>
          </div>

          <div className="metric-card">
            <span className="metric-label">
              GROUND MOVEMENT
            </span>

            <strong className="metric-value">
              {normalizedSensorData.groundMovement}
            </strong>

            <span className="metric-unit">mm</span>
          </div>

          <div className="metric-card">
            <span className="metric-label">
              TEMPERATURE
            </span>

            <strong className="metric-value">
              {normalizedSensorData.temperature}
            </strong>

            <span className="metric-unit">°C</span>
          </div>
        </section>

        {/* =================================================
            MAP + RISK
        ================================================= */}

        <section className="content-grid">
          <div className="panel map-panel">
            <div className="panel-header">
              <div>
                <h2>LANDSLIDE RISK MAP</h2>

                <p>
                  Real-time monitoring for{" "}
                  {location.name}
                </p>
              </div>
            </div>

            <div className="map-container">
              <MapContainer
                center={[location.lat, location.lng]}
                zoom={12}
                scrollWheelZoom={true}
                style={{
                  height: "100%",
                  width: "100%",
                }}
              >
                <MapCenter
                  latitude={location.lat}
                  longitude={location.lng}
                />

                <TileLayer
                  attribution='&copy; OpenStreetMap contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                <Circle
                  center={[
                    location.lat,
                    location.lng,
                  ]}
                  radius={3000}
                  pathOptions={{
                    color:
                      riskLevel === "HIGH"
                        ? "#dc2626"
                        : riskLevel === "MODERATE"
                        ? "#f59e0b"
                        : "#16a34a",
                    fillOpacity: 0.2,
                  }}
                />

                <Marker
                  position={[
                    location.lat,
                    location.lng,
                  ]}
                >
                  <Popup>
                    <strong>
                      {location.name}
                    </strong>
                    <br />
                    Risk: {Math.round(normalizedRisk)}
                    /100
                    <br />
                    Status: {riskLevel}
                  </Popup>
                </Marker>
              </MapContainer>
            </div>
          </div>

          {/* =================================================
              RISK PANEL
          ================================================= */}

          <div className="panel risk-panel">
            <div className="panel-header">
              <div>
                <h2>RISK ASSESSMENT</h2>

                <p>
                  Current landslide probability
                </p>
              </div>
            </div>

            <div className="risk-score">
              <strong>{Math.round(normalizedRisk)}</strong>

              <span>/100</span>
            </div>

            <div className="risk-progress">
              <div
                style={{
                  width: `${Math.min(
                    Math.max(normalizedRisk, 0),
                    100
                  )}%`,
                }}
              />
            </div>

            <div
              className={`risk-status ${getRiskClass(
                normalizedRisk
              )}`}
            >
              {riskLevel} RISK
            </div>

            <div className="risk-factors">
              <h3>Risk Factors</h3>

              <div className="risk-factor">
                <span>Rainfall</span>
                <strong>
                  {normalizedSensorData.rainfall}%
                </strong>
              </div>

              <div className="risk-factor">
                <span>Soil Moisture</span>
                <strong>
                  {normalizedSensorData.soilMoisture}%
                </strong>
              </div>

              <div className="risk-factor">
                <span>Ground Movement</span>
                <strong>
                  {normalizedSensorData.groundMovement}
                  mm
                </strong>
              </div>

              <div className="risk-factor">
                <span>Temperature</span>
                <strong>
                  {normalizedSensorData.temperature}
                  °C
                </strong>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================
            SENSOR STATUS
        ================================================= */}

        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>LIVE SENSOR MONITORING</h2>

              <p>
                Latest readings from connected
                environmental sensors
              </p>
            </div>

            <span className="live-badge">
              ● LIVE
            </span>
          </div>

          <div className="sensor-grid">
            <div className="sensor-card">
              <span>🌧</span>

              <div>
                <small>RAINFALL</small>

                <strong>
                  {normalizedSensorData.rainfall}%
                </strong>
              </div>
            </div>

            <div className="sensor-card">
              <span>🌱</span>

              <div>
                <small>SOIL MOISTURE</small>

                <strong>
                  {normalizedSensorData.soilMoisture}%
                </strong>
              </div>
            </div>

            <div className="sensor-card">
              <span>〽</span>

              <div>
                <small>GROUND MOVEMENT</small>

                <strong>
                  {normalizedSensorData.groundMovement}
                  mm
                </strong>
              </div>
            </div>

            <div className="sensor-card">
              <span>🌡</span>

              <div>
                <small>TEMPERATURE</small>

                <strong>
                  {normalizedSensorData.temperature}
                  °C
                </strong>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================
            RESPONSE
        ================================================= */}

        <section className="content-grid">
          <div className="panel">
            <div className="panel-header">
              <div>
                <h2>EMERGENCY RESPONSE</h2>

                <p>
                  Recommended actions based on
                  current conditions
                </p>
              </div>
            </div>

            {riskLevel === "HIGH" ? (
              <div className="response-danger">
                <h3>⚠ HIGH RISK DETECTED</h3>

                <p>
                  Immediate monitoring and emergency
                  preparedness are recommended.
                </p>

                <ul>
                  <li>
                    Alert local disaster management
                    authorities.
                  </li>

                  <li>
                    Monitor ground movement
                    continuously.
                  </li>

                  <li>
                    Prepare evacuation routes and
                    safe zones.
                  </li>
                </ul>
              </div>
            ) : riskLevel === "MODERATE" ? (
              <div className="response-warning">
                <h3>⚠ MODERATE RISK</h3>

                <p>
                  Continue active monitoring and
                  maintain emergency readiness.
                </p>

                <ul>
                  <li>
                    Monitor rainfall and soil
                    moisture.
                  </li>

                  <li>
                    Check sensor readings regularly.
                  </li>

                  <li>
                    Keep evacuation routes ready.
                  </li>
                </ul>
              </div>
            ) : (
              <div className="response-safe">
                <h3>✓ LOW RISK</h3>

                <p>
                  Current conditions are within
                  acceptable limits.
                </p>

                <ul>
                  <li>
                    Continue normal monitoring.
                  </li>

                  <li>
                    Keep sensors operational.
                  </li>

                  <li>
                    Review conditions periodically.
                  </li>
                </ul>
              </div>
            )}
          </div>

          {/* =================================================
              SYSTEM STATUS
          ================================================= */}

          <div className="panel">
            <div className="panel-header">
              <div>
                <h2>SYSTEM STATUS</h2>

                <p>
                  LANDSAFE AI backend connectivity
                </p>
              </div>
            </div>

            <div className="system-row">
              <span>Backend API</span>

              <strong>
                {apiStatus
                  ? "ONLINE"
                  : error
                  ? "OFFLINE"
                  : "CHECKING..."}
              </strong>
            </div>

            <div className="system-row">
              <span>Dashboard API</span>

              <strong>
                {dashboardData
                  ? "CONNECTED"
                  : "WAITING"}
              </strong>
            </div>

            <div className="system-row">
              <span>Sensor API</span>

              <strong>
                {sensorData
                  ? "CONNECTED"
                  : "WAITING"}
              </strong>
            </div>

            <div className="system-row">
              <span>Risk API</span>

              <strong>
                {riskData
                  ? "CONNECTED"
                  : "WAITING"}
              </strong>
            </div>

            <div className="system-row">
              <span>Last Updated</span>

              <strong>
                {lastUpdated.toLocaleTimeString()}
              </strong>
            </div>
          </div>
        </section>
      </main>

      {/* =================================================
          FOOTER
      ================================================= */}

      <footer className="landsafe-footer">
        <strong>LANDSAFE AI</strong>

        <span>
          Intelligent Landslide Monitoring &
          Environmental Risk Assessment
        </span>

        <span>
          Monitoring: {location.name}, Kerala
        </span>
      </footer>
    </div>
  );
}