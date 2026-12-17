import axios from 'axios';

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
).replace(/\/+$/, '');

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Extract a clear, user-facing error message from an Axios error.
 */
export function extractApiError(error, fallbackMessage = 'Unable to reach the backend server.') {
  if (error.response?.data) {
    const { detail, errors } = error.response.data;
    if (typeof detail === 'string' && detail.trim()) {
      return detail;
    }
    if (Array.isArray(errors) && errors.length > 0) {
      return errors.map((e) => e.message).join('; ');
    }
  }
  if (error.code === 'ECONNABORTED') {
    return 'Request timed out (free-tier backend may be waking up). Please try again in a few seconds.';
  }
  if (error.request && !error.response) {
    return `Cannot connect to the API server (${API_BASE_URL}). Please verify the backend service is running.`;
  }
  return error.message || fallbackMessage;
}

export async function checkApiHealth() {
  const response = await apiClient.get('/api/health');
  return response.data;
}

export async function fetchLeads({ priority = 'All', search = '' } = {}) {
  const params = {};
  if (priority && priority !== 'All') {
    params.priority = priority;
  }
  if (search && search.trim()) {
    params.search = search.trim();
  }
  const response = await apiClient.get('/api/leads', { params });
  return response.data;
}

export async function createLead(leadData) {
  const response = await apiClient.post('/api/leads', leadData);
  return response.data;
}

export async function generateLeadSummary(leadId) {
  const response = await apiClient.post(`/api/leads/${leadId}/summary`, null, {
    timeout: 25000,
  });
  return response.data;
}
