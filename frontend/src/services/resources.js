import api from './api';

function crud(path) {
  return {
    list: (params) => api.get(path, { params }).then((r) => r.data),
    get: (id) => api.get(`${path}/${id}`).then((r) => r.data),
    create: (body) => api.post(path, body).then((r) => r.data),
    update: (id, body) => api.put(`${path}/${id}`, body).then((r) => r.data),
    remove: (id) => api.delete(`${path}/${id}`),
  };
}

export const customerService = crud('/api/customers');
export const agentService = crud('/api/agents');
export const warehouseService = crud('/api/warehouses');

export const userService = {
  ...crud('/api/users'),
  resetPassword: (id, newPassword) => api.put(`/api/users/${id}/password`, { newPassword }).then((r) => r.data),
};

export const deliveryService = {
  list: (params) => api.get('/api/deliveries', { params }).then((r) => r.data),
  assign: (body) => api.post('/api/deliveries', body).then((r) => r.data),
  updateStatus: (id, status, notes) => api.put(`/api/deliveries/${id}/status`, { status, notes }).then((r) => r.data),
  unassign: (id) => api.delete(`/api/deliveries/${id}`),
};

export const notificationService = {
  list: (params) => api.get('/api/notifications', { params }).then((r) => r.data),
  unreadCount: () => api.get('/api/notifications/unread-count').then((r) => r.data.count),
  markRead: (id) => api.put(`/api/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => api.put('/api/notifications/read-all').then((r) => r.data),
};

export const dashboardService = {
  stats: () => api.get('/api/dashboard/stats').then((r) => r.data),
};

export const reportService = {
  summary: () => api.get('/api/reports/summary').then((r) => r.data),
  /** Downloads through axios so the Authorization header is sent. */
  async downloadShipmentsCsv() {
    const res = await api.get('/api/reports/shipments.csv', { responseType: 'blob' });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'shipments.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};
