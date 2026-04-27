import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || `${window.location.origin}/api`;

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  const method = String(config.method || 'GET').toUpperCase();
  const requestBody =
    method === 'GET' || method === 'DELETE' ? undefined : config.data;

  // Frontend request debug log for API tracing.
  console.log('[API Request]', {
    method,
    url: `${config.baseURL}${config.url}`,
    params: config.params,
    body: requestBody,
  });

  return config;
});

apiClient.interceptors.response.use(
  (response) => {
    console.log('[API Response]', {
      status: response.status,
      url: `${response.config.baseURL}${response.config.url}`,
      data: response.data,
    });
    return response;
  },
  (error) => {
    console.error('[API Error]', {
      url: `${error.config?.baseURL || ''}${error.config?.url || ''}`,
      status: error.response?.status,
      data: error.response?.data,
      message: error.message,
    });

    const validationErrors = error.response?.data?.errors;
    const message =
      error.response?.data?.message ||
      (Array.isArray(validationErrors) ? validationErrors.join(', ') : null) ||
      error.response?.data?.error ||
      error.message ||
      'Network error';

    return Promise.reject(new Error(message));
  }
);

const request = async (method, url, data = null, config = {}) => {
  const requestConfig = { method, url, ...config };
  if (data !== null && data !== undefined) {
    requestConfig.data = data;
  }

  const response = await apiClient(requestConfig);
  return response.data;
};

export const api = {
  auth: {
    login: (credentials) => request('post', '/auth/login', credentials),
    register: (userData) => request('post', '/auth/register', userData),
    getCurrentUser: () => request('get', '/auth/me'),
    logout: () => request('post', '/auth/logout'),
  },

  receptionist: {
    registerPatient: (patientData) =>
      request('post', '/receptionist/register-patient', patientData),
  },

  patient: {
    register: (patientData) => request('post', '/patient/register', patientData),
    login: (credentials) => request('post', '/patient/login', credentials),
    getProfile: () => request('get', '/patient/profile'),
    getById: (patientId) => request('get', `/patient/${encodeURIComponent(patientId)}`),
    updateVitals: (patientId, vitals) =>
      request('put', `/patient/${encodeURIComponent(patientId)}/vitals`, vitals),
  },

  doctor: {
    register: (doctorData) => request('post', '/doctor/register', doctorData),
    getQueue: (department) =>
      request('get', '/doctor/queue', null, {
        params: department ? { department } : undefined,
      }),
    callNext: (department) => request('post', '/doctor/call-next', { department }),
    completeConsultation: (queueId, notes) =>
      request('post', '/doctor/complete', { queueId, notes }),
    removePatient: (queueId, reason) => request('post', '/doctor/remove', { queueId, reason }),
    markNoShow: (queueId, reason) => request('post', '/queue/no-show', { queueId, reason }),
  },

  admin: {
    getStats: () => request('get', '/admin/stats'),
    getUsers: () => request('get', '/admin/users'),
    getQueueOverview: () => request('get', '/queue/stats'),
  },

  queue: {
    getStats: (department) =>
      department
        ? request('get', `/queue/stats/${encodeURIComponent(department)}`)
        : request('get', '/queue/stats'),
    getPosition: (queueId) => request('get', `/queue/position/${encodeURIComponent(queueId)}`),
    getWaitTime: (patientId) => request('get', `/queue/wait-time/${encodeURIComponent(patientId)}`),
  },

  protected: {
    profile: () => request('get', '/protected/profile'),
  },
};

export default api;
