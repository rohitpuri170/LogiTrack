import api from './api';

export const authService = {
  login: (email, password) => api.post('/api/auth/login', { email, password }).then((r) => r.data),
  register: (payload) => api.post('/api/auth/register', payload).then((r) => r.data),
  me: () => api.get('/api/auth/me').then((r) => r.data),
  updateProfile: (fullName) => api.put('/api/auth/me', { fullName }).then((r) => r.data),
  changePassword: (currentPassword, newPassword) =>
    api.put('/api/auth/password', { currentPassword, newPassword }).then((r) => r.data),
};
