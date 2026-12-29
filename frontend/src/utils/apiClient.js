import axios from 'axios';
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/' : 'http://localhost:8000'),
  withCredentials: true,
  headers: { 'X-Requested-With': 'GigFlow', 'Content-Type':'application/json' },
  timeout: 20000,
});
let unauthorizedHandler = null;
export const setUnauthorizedHandler = handler => { unauthorizedHandler = handler; };
apiClient.interceptors.response.use(response=>response, error=>{
  if (error.response?.status === 401 && !String(error.config?.url || '').startsWith('/api/auth/')) {
    unauthorizedHandler?.();
  }
  return Promise.reject(error);
});
export default apiClient;
