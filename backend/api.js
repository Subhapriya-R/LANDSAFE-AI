const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

const PORT = 5000;

// =================================
// SENSOR DATA
// =================================

let sensors = {
  rainfall: 72,
  soilMoisture: 68,
  groundMovement: 42,
  temperature: 27,
};

// =================================
// SIMULATE LIVE SENSOR CHANGES
// =================================

function updateSensors() {
  sensors.rainfall = Math.round(
    Math.max(
      0,
      Math.min(
        100,
        sensors.rainfall + (Math.random() * 6 - 3)
      )
    )
  );

  sensors.soilMoisture = Math.round(
    Math.max(
      0,
      Math.min(
        100,
        sensors.soilMoisture + (Math.random() * 4 - 2)
      )
    )
  );

  sensors.groundMovement = Math.round(
    Math.max(
      0,
      Math.min(
        100,
        sensors.groundMovement + (Math.random() * 5 - 2.5)
      )
    )
  );

  sensors.temperature = Number(
    Math.max(
      15,
      Math.min(
        40,
        sensors.temperature + (Math.random() * 2 - 1)
      )
    ).toFixed(1)
  );
}

// Update simulated sensors every 10 seconds
setInterval(() => {
  updateSensors();

  console.log(
    "LIVE SENSOR UPDATE:",
    sensors
  );
}, 10000);

// =================================
// CALCULATE LANDSLIDE RISK
// =================================

function calculateRisk(data) {
  const rainfallScore = data.rainfall;
  const soilScore = data.soilMoisture;
  const movementScore = data.groundMovement;

  const risk =
    rainfallScore * 0.4 +
    soilScore * 0.3 +
    movementScore * 0.3;

  return Math.round(
    Math.min(100, Math.max(0, risk))
  );
}

// =================================
// RISK LEVEL
// =================================

function getRiskLevel(score) {
  if (score >= 75) {
    return "CRITICAL";
  }

  if (score >= 50) {
    return "HIGH";
  }

  if (score >= 30) {
    return "MODERATE";
  }

  return "LOW";
}

// =================================
// SENSOR API
// =================================

app.get("/api/sensors", (req, res) => {
  res.json({
    success: true,

    location:
      req.query.location ||
      "Munnar, Kerala",

    sensors: {
      rainfall: sensors.rainfall,
      soilMoisture: sensors.soilMoisture,
      groundMovement: sensors.groundMovement,
      temperature: sensors.temperature,
    },

    timestamp: new Date().toISOString(),
  });
});

// =================================
// RISK API
// =================================

app.get("/api/risk", (req, res) => {
  const riskScore =
    calculateRisk(sensors);

  const riskLevel =
    getRiskLevel(riskScore);

  res.json({
    success: true,

    location:
      req.query.location ||
      "Munnar, Kerala",

    riskScore,

    riskLevel,

    sensors: {
      rainfall: sensors.rainfall,
      soilMoisture: sensors.soilMoisture,
      groundMovement: sensors.groundMovement,
      temperature: sensors.temperature,
    },

    timestamp: new Date().toISOString(),
  });
});

// =================================
// HEALTH CHECK
// =================================

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message:
      "LANDSAFE AI backend is running",
    timestamp:
      new Date().toISOString(),
  });
});

// =================================
// ROOT API
// =================================

app.get("/", (req, res) => {
  res.json({
    name: "LANDSAFE AI",
    status: "online",
    message:
      "Landslide Risk Monitoring API",
    endpoints: [
      "/api/health",
      "/api/sensors",
      "/api/risk",
    ],
  });
});

// =================================
// START SERVER
// =================================

app.listen(PORT, () => {
  console.log(
    `LANDSAFE AI backend running on http://localhost:${PORT}`
  );
});