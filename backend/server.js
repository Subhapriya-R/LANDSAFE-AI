const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

const PORT = 5000;

// ============================================
// SENSOR DATA
// ============================================

let sensors = {
  rainfall: 72,
  soilMoisture: 68,
  groundMovement: 42,
  temperature: 27,
};

// ============================================
// RISK CALCULATION
// ============================================

function calculateRisk(data) {
  const rainfallScore = data.rainfall;
  const soilScore = data.soilMoisture;
  const movementScore = data.groundMovement;

  const risk =
    rainfallScore * 0.4 +
    soilScore * 0.3 +
    movementScore * 0.3;

  return Math.round(Math.min(100, Math.max(0, risk)));
}

// ============================================
// RISK LEVEL
// ============================================

function getRiskLevel(score) {
  if (score >= 75) return "CRITICAL";
  if (score >= 50) return "HIGH";
  if (score >= 30) return "MODERATE";
  return "LOW";
}

// ============================================
// RECOMMENDED ACTION
// ============================================

function getRecommendedAction(level) {
  switch (level) {
    case "CRITICAL":
      return "Evacuate immediately and follow local emergency instructions.";

    case "HIGH":
      return "Prepare for possible evacuation and monitor emergency alerts.";

    case "MODERATE":
      return "Stay alert and continue monitoring environmental conditions.";

    default:
      return "Continue normal monitoring.";
  }
}

// ============================================
// DASHBOARD API
// ============================================

app.get("/api/dashboard", (req, res) => {
  const location = req.query.location || "Munnar, Kerala";

  const riskScore = calculateRisk(sensors);
  const riskLevel = getRiskLevel(riskScore);

  res.json({
    success: true,

    location,

    risk: {
      score: riskScore,
      level: riskLevel,
      recommendedAction: getRecommendedAction(riskLevel),
    },

    sensors: {
      rainfall: sensors.rainfall,
      soilMoisture: sensors.soilMoisture,
      groundMovement: sensors.groundMovement,
      temperature: sensors.temperature,
    },

    system: {
      status: "LIVE",
      monitoring: true,
      aiStatus: "ACTIVE",
    },

    timestamp: new Date().toISOString(),
  });
});

// ============================================
// SENSOR API
// ============================================

app.get("/api/sensors", (req, res) => {
  res.json({
    success: true,
    location: req.query.location || "Munnar, Kerala",
    sensors,
    timestamp: new Date().toISOString(),
  });
});

// ============================================
// RISK API
// ============================================

app.get("/api/risk", (req, res) => {
  const riskScore = calculateRisk(sensors);
  const riskLevel = getRiskLevel(riskScore);

  res.json({
    success: true,
    location: req.query.location || "Munnar, Kerala",
    riskScore,
    riskLevel,
    sensors,
    recommendedAction: getRecommendedAction(riskLevel),
    timestamp: new Date().toISOString(),
  });
});

// ============================================
// STATUS API
// ============================================

app.get("/api/status", (req, res) => {
  const riskScore = calculateRisk(sensors);
  const riskLevel = getRiskLevel(riskScore);

  res.json({
    success: true,
    status: "LIVE",
    backend: "ONLINE",
    ai: "ACTIVE",
    monitoring: true,
    riskLevel,
    riskScore,
    location: "Munnar, Kerala",
    timestamp: new Date().toISOString(),
  });
});

// ============================================
// HEALTH CHECK
// ============================================

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "LANDSAFE AI backend is running",
    status: "healthy",
    port: PORT,
    timestamp: new Date().toISOString(),
  });
});

// ============================================
// ROOT ROUTE
// ============================================

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "LANDSAFE AI API is running",
    endpoints: [
      "/api/dashboard",
      "/api/sensors",
      "/api/risk",
      "/api/status",
      "/api/health",
    ],
  });
});

// ============================================
// START SERVER
// ============================================

// Dashboard API
app.get("/api/dashboard", (req, res) => {
  const riskScore = calculateRisk(sensors);
  const riskLevel = getRiskLevel(riskScore);

  res.json({
    success: true,
    location: req.query.location || "Munnar, Kerala",

    risk: {
      score: riskScore,
      level: riskLevel,
    },

    sensors: {
      rainfall: sensors.rainfall,
      soilMoisture: sensors.soilMoisture,
      groundMovement: sensors.groundMovement,
      temperature: sensors.temperature,
    },

    status: {
      backend: "ONLINE",
      monitoring: "ACTIVE",
      alerts: riskLevel === "CRITICAL" || riskLevel === "HIGH"
        ? "ACTIVE"
        : "NORMAL",
    },

    timestamp: new Date().toISOString(),
  });
});
app.listen(PORT, () => {
  console.log("======================================");
  console.log("   LANDSAFE AI BACKEND");
  console.log("======================================");
  console.log(`Server running on http://localhost:${PORT}`);
  console.log("");
  console.log("Available endpoints:");
  console.log(`http://localhost:${PORT}/`);
  console.log(`http://localhost:${PORT}/api/dashboard`);
  console.log(`http://localhost:${PORT}/api/sensors`);
  console.log(`http://localhost:${PORT}/api/risk`);
  console.log(`http://localhost:${PORT}/api/status`);
  console.log(`http://localhost:${PORT}/api/health`);
  console.log("======================================");
});