import { useEffect, useRef } from "react";

function Nermap({ location, riskScore, sensors }) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const circleRef = useRef(null);

  const getRiskColor = () => {
    if (riskScore >= 75) return "#ef4444";
    if (riskScore >= 50) return "#f97316";
    if (riskScore >= 30) return "#eab308";
    return "#22c55e";
  };

  const getRiskLevel = () => {
    if (riskScore >= 75) return "CRITICAL";
    if (riskScore >= 50) return "HIGH";
    if (riskScore >= 30) return "MODERATE";
    return "LOW";
  };

  const locations = {
    "Munnar, Kerala": [10.0889, 77.0595],
    "Wayanad, Kerala": [11.6854, 76.1320],
    "Idukki, Kerala": [9.8494, 76.9720],
    "Kodaikanal, Tamil Nadu": [10.2381, 77.4892],
    "Ooty, Tamil Nadu": [11.4064, 76.6932],
  };

  useEffect(() => {
    if (!window.L || !mapRef.current) return;

    const coordinates =
      locations[location] || locations["Munnar, Kerala"];

    // Create map only once
    if (!mapInstanceRef.current) {
      mapInstanceRef.current = window.L.map(
        mapRef.current
      ).setView(coordinates, 12);

      window.L.tileLayer(
        "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
          attribution:
            "&copy; OpenStreetMap contributors",
        }
      ).addTo(mapInstanceRef.current);
    }

    const map = mapInstanceRef.current;

    const color = getRiskColor();
    const level = getRiskLevel();

    // Move map
    map.setView(coordinates, 12);

    // Remove previous marker
    if (markerRef.current) {
      markerRef.current.remove();
    }

    // Remove previous risk zone
    if (circleRef.current) {
      circleRef.current.remove();
    }

    // Risk marker
    markerRef.current =
      window.L.circleMarker(coordinates, {
        radius: 12,
        color: "#ffffff",
        weight: 3,
        fillColor: color,
        fillOpacity: 1,
      }).addTo(map);

    markerRef.current.bindPopup(`
      <div style="min-width:190px">
        <strong style="font-size:16px">
          LANDSAFE AI
        </strong>

        <br />

        <span>
          📍 ${location}
        </span>

        <hr />

        <strong>
          Risk: ${level}
        </strong>

        <br />

        <strong>
          Score: ${riskScore}/100
        </strong>

        <br /><br />

        🌧️ Rainfall:
        ${sensors?.rainfall ?? 0}%

        <br />

        💧 Soil:
        ${sensors?.soilMoisture ?? 0}%

        <br />

        📈 Movement:
        ${sensors?.groundMovement ?? 0}%
      </div>
    `);

    // Risk zone
    circleRef.current =
      window.L.circle(coordinates, {
        radius: 2500 + riskScore * 20,
        color: color,
        fillColor: color,
        fillOpacity: 0.18,
        weight: 2,
      }).addTo(map);

    // Open popup automatically
    markerRef.current.openPopup();

  }, [location, riskScore, sensors]);

  return (
    <div className="map-container">

      <div
        ref={mapRef}
        className="landsafe-map"
      ></div>

      {/* MAP OVERLAY */}

      <div className="map-overlay">

        <div className="map-risk-indicator">

          <span
            className="map-risk-dot"
            style={{
              backgroundColor:
                getRiskColor(),
            }}
          ></span>

          <div>

            <small>
              CURRENT RISK
            </small>

            <strong>
              {getRiskLevel()}
            </strong>

          </div>

        </div>

        <div className="map-score">
          {riskScore}
          <small>/100</small>
        </div>

      </div>

      {/* MAP LEGEND */}

      <div className="map-legend">

        <strong>
          RISK ZONES
        </strong>

        <span>
          <i className="map-low"></i>
          Low
        </span>

        <span>
          <i className="map-moderate"></i>
          Moderate
        </span>

        <span>
          <i className="map-high"></i>
          High
        </span>

        <span>
          <i className="map-critical"></i>
          Critical
        </span>

      </div>

    </div>
  );
}

export default Nermap;