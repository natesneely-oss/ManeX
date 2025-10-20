const statusEl = document.getElementById('status');
const detailsEl = document.getElementById('details');
function deriveDefaultBackendUrl() {
  if (window.location.hostname) {
    return `http://${window.location.hostname}:5000`;
  }

  return 'http://localhost:5000';
}

const backendUrl = window.env?.VITE_BACKEND_URL || deriveDefaultBackendUrl();

async function checkBackend() {
  try {
    const response = await fetch(`${backendUrl}/health`);
    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }

    const payload = await response.json();
    statusEl.textContent = payload.message || `Backend status: ${payload.status}`;
    detailsEl.textContent = JSON.stringify(payload, null, 2);
  } catch (error) {
    statusEl.textContent = `Unable to reach backend: ${error.message}`;
    detailsEl.textContent = JSON.stringify(
      {
        status: 'error',
        message: error.message,
        attemptedUrl: `${backendUrl}/health`
      },
      null,
      2
    );
  }
}

checkBackend();
