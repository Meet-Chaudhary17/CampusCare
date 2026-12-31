import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000/api/v1' : '/api/v1');
const api = axios.create({ baseURL: API_URL, timeout: 65000, allowAbsoluteUrls: false });

let lastWarmup = 0;
export function warmApi() {
  if (Date.now() - lastWarmup < 60000) return;
  lastWarmup = Date.now();
  // Start Render on the first auth screen, before the user submits credentials.
  void api.get('/health').catch(() => {});
}

api.interceptors.request.use(config => {
  const token = sessionStorage.getItem('token');
  if (token && (!config.url.startsWith('/auth/') || config.url === '/auth/logout')) {
    config.headers.Authorization = 'Bearer ' + token;
  }
  return config;
});

api.interceptors.response.use(response => response, error => {
  const { data, status } = error.response || {};
  if (status === 401 && error.config?.headers?.Authorization === 'Bearer ' + sessionStorage.getItem('token')) {
    window.dispatchEvent(new Event('campuscare:signout'));
  }
  const failure = new Error(data?.error?.message || data?.message || 'Could not reach CampusCare. Please try again.');
  failure.status = status;
  failure.data = data;
  return Promise.reject(failure);
});
export default api;
