const API_BASE_URL = "http://localhost:5000/api";

// Get complete dashboard data
export async function getDashboardData(location = "Munnar, Kerala") {
  const response = await fetch(
    `${API_BASE_URL}/dashboard?location=${encodeURIComponent(location)}`
  );

  if (!response.ok) {
    throw new Error("Failed to load dashboard data");
  }

  return response.json();
}

// Get sensor data
export async function getSensorData(location = "Munnar, Kerala") {
  const response = await fetch(
    `${API_BASE_URL}/sensors?location=${encodeURIComponent(location)}`
  );

  if (!response.ok) {
    throw new Error("Failed to load sensor data");
  }

  return response.json();
}

// Get risk data
export async function getRiskData(location = "Munnar, Kerala") {
  const response = await fetch(
    `${API_BASE_URL}/risk?location=${encodeURIComponent(location)}`
  );

  if (!response.ok) {
    throw new Error("Failed to load risk data");
  }

  return response.json();
}

// Check backend status
export async function getApiStatus() {
  const response = await fetch(`${API_BASE_URL}/status`);

  if (!response.ok) {
    throw new Error("Backend is offline");
  }

  return response.json();
}

// Health check
export async function getHealth() {
  const response = await fetch(`${API_BASE_URL}/health`);

  if (!response.ok) {
    throw new Error("Backend health check failed");
  }

  return response.json();
}