const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export async function apiFetch(path, options = {}) {
  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("token") || localStorage.getItem("token")
      : null;

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(options.headers || {}),
    },
  });

  const json = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(json.message || `Gagal (Status: ${res.status})`);
  }

  return json; // { status, message, data }
}

export async function apiUpload(path, formData, method = "POST") {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: formData,
  });

  const json = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(json.message || `Gagal (Status: ${res.status})`);
  }

  return json;
}


export const assetUrl = (p) =>
  !p ? "" : /^https?:\/\//.test(p) ? p : `${BASE_URL.replace(/\/api\/?$/, "")}${p}`;

export const authApi = {

  register: (body) => apiFetch('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body) => apiFetch('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  getme: () => apiFetch('/auth/getMe'),
  updateProfile: (body) => apiFetch('/auth/profile', { method: 'PATCH', body: JSON.stringify(body) }),
  changePassword: (body) => apiFetch('/auth/password', { method: 'PATCH', body: JSON.stringify(body) }),
  uploadProfilePicture: (formData) => apiUpload('/auth/avatar', formData, 'POST'),
  submitEOApplication: (body) =>
    apiFetch('/auth/eo-application', {
        method: 'POST',
        body: JSON.stringify(body)
    }),
}

export const adminApi = {
  getAllUser: () => apiFetch('/admin/users'),
  statusUser: (id) => apiFetch(`/admin/users/${id}/status`, { method: 'PATCH' }),

  getConcert: () => apiFetch('/admin/concert'),
  getConcertById: (id) => apiFetch(`/admin/concert/${id}`),
  resolveConcertIncident: (id, body) =>
  apiFetch(`/admin/concert/${id}/resolve`, {
    method: "POST",
    body: JSON.stringify(body),
  }),
  removeConcert: (id) => apiFetch(`/admin/concert/${id}`, { method: "DELETE" }),
  getDashboard: () => apiFetch('/admin/dashboard'),
  getConcertReport: (id) => apiFetch(`/admin/concert/${id}/report`),
  getAllEO: () => apiFetch('/admin/eo'),
  createEO: (body) => apiFetch('/admin/eo', { method: 'POST', body: JSON.stringify(body) }),
  approveEO: (id) => apiFetch(`/admin/eo/${id}/approve`, { method: 'PATCH' }),
  rejectEO: (id) => apiFetch(`/admin/eo/${id}/reject`, { method: 'PATCH' }),
  getAllOrders: ({ page = 1, limit = 10, status = "" } = {}) => apiFetch(`/admin/orders?page=${page}&limit=${limit}&status=${status}`),

    // SETTLEMENTS
  getSettlements: (params = {}) =>
    apiFetch(`/admin/settlements?${new URLSearchParams(params)}`),

  getSettlementById: (id) =>
    apiFetch(`/admin/settlements/${id}`),

  finishConcert: (concertId, body = {}) =>
    apiFetch(`/admin/concerts/${concertId}/finish`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  refreshSettlement: (id) =>
    apiFetch(`/admin/settlements/${id}/refresh`, {
      method: "POST",
    }),

  approveSettlement: (id) =>
    apiFetch(`/admin/settlements/${id}/approve`, {
      method: "POST",
    }),

  markSettlementPaid: (id, reference = "") =>
    apiFetch(`/admin/settlements/${id}/mark-paid`, {
      method: "POST",
      body: JSON.stringify({ reference }),
    }),
    getEOApplications: (params = {}) =>
    apiFetch(`/admin/eo-applications?${new URLSearchParams(params)}`),

approveEOApplication: (id) =>
    apiFetch(`/admin/eo-applications/${id}/approve`, {
        method: 'PATCH'
    }),

rejectEOApplication: (id) =>
    apiFetch(`/admin/eo-applications/${id}/reject`, {
        method: 'PATCH'
    }),

    resolveConcertIncident: (id, body) =>
    apiFetch(`/admin/concert/${id}/resolve`, {
        method: "POST",
        body: JSON.stringify(body),
    }),
}

export const organizerApi = {
  getDashboard: () => apiFetch(`/eo/dashboard`),
  getProfile: () => apiFetch(`/eo/profile`),
  updateProfile: (body) => apiFetch("/eo/profile", { method: "PUT", body: JSON.stringify(body) }),

  createConcert: (body) => apiFetch("/eo/concerts", { method: "POST", body: JSON.stringify(body) }),
  getMyConcert: () => apiFetch(`/eo/concerts`),
  getMyConcertById: (id) => apiFetch(`/eo/concerts/${id}`),
  getConcertIncident: (id) => apiFetch(`/eo/concerts/${id}/incident`), // new
  updateConcert: (id, body) => apiFetch(`/eo/concerts/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deleteConcert: (id) => apiFetch(`/eo/concerts/${id}`, { method: "DELETE" }),
  publishConcert: (id) => apiFetch(`/eo/concerts/${id}/publish`, { method: "PATCH" }),
  cancelConcert: (id) => apiFetch(`/eo/concerts/${id}/cancel`, { method: "PATCH" }),

  getTiers: (concertId) => apiFetch(`/eo/concerts/${concertId}/tiers`, { method: 'GET' }),
  createTier: (concertId, body) => apiFetch(`/eo/concerts/${concertId}/tiers`, { method: "POST", body: JSON.stringify(body) }),
  updateTier: (id, body) => apiFetch(`/eo/tiers/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deleteTier: (id) => apiFetch(`/eo/tiers/${id}`, { method: "DELETE" }),

  getConcertReport: (id) => apiFetch(`/eo/concerts/${id}/report`),
  getConcertOrder: (id, params) => apiFetch(`/eo/concerts/${id}/orders?page=${params.page}&limit=${params.limit}${params.status ? `&status=${params.status}` : ''}`),
  getAttendees: (id) => apiFetch(`/eo/concerts/${id}/attendees`),

  //gate
  scanTicket: (body) => apiFetch("/gate/scan", { method: "POST", body: JSON.stringify(body) }),
  getCheckinCount: (concertId) => apiFetch(`/gate/concerts/${concertId}/count`),

  updateConcertWithLayout: (id, formData) => apiUpload(`/eo/concerts/${id}`, formData, "PUT"),
  createConcertWithLayout: (formData) => apiUpload("/eo/concerts", formData, "POST"),

    // SETTLEMENTS
  getMySettlements: (params = {}) =>
    apiFetch(`/eo/settlements?${new URLSearchParams(params)}`),

  getMySettlementById: (id) =>
    apiFetch(`/eo/settlements/${id}`),

  getConcertIncident: (id) =>
    apiFetch(`/eo/concerts/${id}/incident`),
  
}

export const concertApi = {
  getConcert: (params = {}) => apiFetch(`/concerts?${new URLSearchParams(params)}`),
  getDetailConcert: (id) => apiFetch(`/concerts/${id}`),
  getMyConcert: () => apiFetch('/concerts/my'),
}

export const orderApi = {
  createOrder: (body) => apiFetch('/orders', { method: 'POST', body: JSON.stringify(body) }),
  getOrder: (status) => apiFetch(`/orders${status ? `?status=${status}` : ''}`),
  detailOrder: (id) => apiFetch(`/orders/${id}`),
  cancelOrder: (id) => apiFetch(`/orders/${id}/cancel`, { method: 'POST' }),
  payOrder: (id) => apiFetch(`/orders/${id}/pay`, { method: 'POST' }),
  statusOrder: (id) => apiFetch(`/orders/${id}/status`),
};
export const ticketApi = {
  getTicket: () => apiFetch('/tickets'),
  detailTicket: (id) => apiFetch(`/tickets/${id}`),   // includes qr_image
};

export const notifApi = {
  getNotif: (unread) => apiFetch(`/notifications${unread ? '?unread=true' : ''}`),
  readNotif: (id) => apiFetch(`/notifications/${id}/read`, { method: 'PATCH' }),
  readAllNotif: () => apiFetch('/notifications/read-all', { method: 'PATCH' }),
  removeNotif: (id) => apiFetch(`/notifications/${id}`, { method: 'DELETE' }),
};


export const settlementApi = {
    // ADMIN
    getAll: (params = {}) => apiFetch(`/admin/settlements?${new URLSearchParams(params)}`),
    getById: (id) => apiFetch(`/admin/settlements/${id}`),

    finishConcert: (concertId, body = {}) => 
      apiFetch(`/admin/concerts/${concertId}/finish`, { method: 'POST', body: JSON.stringify(body) }),
    
    refresh: (id) => apiFetch(`/admin/settlements/${id}/refresh`, { method: 'POST'}),
    approve: (id) => apiFetch(`/admin/settlements/${id}/approve`, { method: 'POST' }),
    markPaid: (id, reference) =>
        apiFetch(`/admin/settlements/${id}/mark-paid`, { method: 'POST', body: JSON.stringify({ reference }) }),
    
    // EVENT ORGANIZER
    getMySettlements: (params = {}) =>
        apiFetch(`/eo/settlements?${new URLSearchParams(params)}`),
    getMySettlementById: (id) =>
        apiFetch(`/eo/settlements/${id}`)
};
