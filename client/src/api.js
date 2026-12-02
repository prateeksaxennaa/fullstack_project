import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
});

let cachedCsrfToken = null;
let csrfPromise = null;

async function fetchCsrfToken() {
  if (cachedCsrfToken) {
    return cachedCsrfToken;
  }
  if (!csrfPromise) {
    csrfPromise = axios
      .get(`${BASE_URL}/auth/csrf-token`, { withCredentials: true })
      .then((res) => {
        cachedCsrfToken = res.data.csrfToken;
        return cachedCsrfToken;
      })
      .finally(() => {
        csrfPromise = null;
      });
  }
  return csrfPromise;
}

const MUTATING_METHODS = new Set(['post', 'put', 'patch', 'delete']);

api.interceptors.request.use(async (config) => {
  const method = (config.method || 'get').toLowerCase();
  if (MUTATING_METHODS.has(method)) {
    const token = await fetchCsrfToken();
    if (token) {
      config.headers['X-CSRF-Token'] = token;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const message = error.response?.data?.message || '';
    if (
      error.response?.status === 403 &&
      message.toLowerCase().includes('csrf') &&
      originalRequest &&
      !originalRequest._csrfRetried
    ) {
      originalRequest._csrfRetried = true;
      cachedCsrfToken = null;
      const freshToken = await fetchCsrfToken();
      if (freshToken) {
        originalRequest.headers['X-CSRF-Token'] = freshToken;
      }
      return api(originalRequest);
    }
    return Promise.reject(error);
  }
);

export default api;
