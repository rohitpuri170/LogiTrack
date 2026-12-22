import api from './api';

export const shipmentService = {
  list: (params) => api.get('/api/shipments', { params }).then((r) => r.data),
  get: (id) => api.get(`/api/shipments/${id}`).then((r) => r.data),
  history: (id) => api.get(`/api/shipments/${id}/history`).then((r) => r.data),
  create: (body) => api.post('/api/shipments', body).then((r) => r.data),
  update: (id, body) => api.put(`/api/shipments/${id}`, body).then((r) => r.data),
  remove: (id) => api.delete(`/api/shipments/${id}`),
  updateStatus: (id, { status, note, warehouseId }) =>
    api.put(`/api/shipments/${id}/status`, null, { params: { status, note, warehouseId } }).then((r) => r.data),
  /** Public endpoint: status and events only, no personal data. */
  publicTrack: (trackingNumber) => api.get(`/api/track/${encodeURIComponent(trackingNumber)}`).then((r) => r.data),
};
