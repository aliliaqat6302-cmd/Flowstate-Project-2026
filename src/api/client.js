// Self-hosted API client. Talks to the Express + PostgreSQL server in /server.
//
// Shape: auth / entities / functions / integrations. Kept as a single
// object export so call sites read as `api.entities.Product.list(...)`,
// `api.auth.me()`, `api.functions.invoke(...)`, etc.

const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";
const TOKEN_KEY = "flowstate_auth_token";

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

/** @param {string} path @param {{ method?: string, body?: unknown, headers?: Record<string, string>, token?: string }} [options] */
async function request(path, { method = "GET", body, headers = {}, token = getToken() } = {}) {

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    // no JSON body (e.g. 204)
  }

  if (!res.ok) {
    const message = data?.error || res.statusText || "Request failed";
    throw Object.assign(new Error(message), { status: res.status, data });
  }

  return data;
}

function makeEntityClient(entityName) {
  return {
    list: (sort, limit) => {
      const params = new URLSearchParams();
      if (sort) params.set("sort", sort);
      if (limit) params.set("limit", String(limit));
      const qs = params.toString();
      return request(`/entities/${entityName}${qs ? `?${qs}` : ""}`);
    },
    filter: (query = {}, sort, limit) =>
      request(`/entities/${entityName}/filter`, {
        method: "POST",
        body: { query, sort, limit },
      }),
    get: (id) => request(`/entities/${entityName}/${id}`),
    create: (data) => request(`/entities/${entityName}`, { method: "POST", body: data }),
    update: (id, data) => request(`/entities/${entityName}/${id}`, { method: "PUT", body: data }),
    delete: (id) => request(`/entities/${entityName}/${id}`, { method: "DELETE" }),
  };
}

const ENTITY_NAMES = [
  "Branch",
  "CashRegister",
  "CashTransaction",
  "Category",
  "Customer",
  "Expense",
  "FiscalYear",
  "InventoryMovement",
  "POSOrder",
  "PrintSetting",
  "Product",
  "Purchase",
  "Sale",
  "SaleReturn",
  "Supplier",
  "Unit",
  "Warehouse",
];

const entities = Object.fromEntries(ENTITY_NAMES.map((name) => [name, makeEntityClient(name)]));

export const api = {
  auth: {
    me: () => request("/auth/me"),
    updateProfile: (name) => request("/auth/me", { method: "PATCH", body: { name } }),
    deleteAccount: (confirmation) => request("/auth/me", { method: "DELETE", body: { confirmation } }),

    isAuthenticated: () => !!getToken(),

    loginViaEmailPassword: async (email, password) => {
      const result = await request("/auth/login", { method: "POST", body: { email, password } });
      if (result?.access_token) setToken(result.access_token);
      return result;
    },

    register: (payload) => request("/auth/register", { method: "POST", body: payload }),

    verifyOtp: ({ email, otpCode }) =>
      request("/auth/verify-otp", { method: "POST", body: { email, otpCode } }),

    resendOtp: (email) => request("/auth/resend-otp", { method: "POST", body: { email } }),

    resetPasswordRequest: (email) => request("/auth/reset-password-request", { method: "POST", body: { email } }),

    resetPassword: ({ resetToken, newPassword }) =>
      request("/auth/reset-password", { method: "POST", body: { resetToken, newPassword } }),

    setToken: (token) => setToken(token),

    // Social login isn't wired up on this backend. Kept as a no-crash stub
    // so the "Continue with Google" button doesn't break; swap in a real
    // OAuth flow (e.g. Passport.js) if you need it.
    loginWithProvider: () => {
      alert("Social login isn't configured on this backend yet.");
    },

    logout: (redirectUrl) => {
      setToken(null);
      if (redirectUrl) {
        window.location.href = "/login";
      }
    },

    redirectToLogin: () => {
      window.location.href = "/login";
    },
  },

  customerPortal: {
    access: (customerId) => request(`/customer-portal/access/${customerId}`),
    enable: (customerId, email) => request(`/customer-portal/access/${customerId}`, { method: "PUT", body: { email } }),
    revoke: (customerId) => request(`/customer-portal/access/${customerId}`, { method: "DELETE" }),
    sendCode: (accessId, email) => request("/customer-portal/code", { method: "POST", body: { accessId, email }, token: null }),
    verify: (accessId, email, code) => request("/customer-portal/verify", { method: "POST", body: { accessId, email, code }, token: null }),
    me: (token) => request("/customer-portal/me", { token }),
  },

  entities,

  functions: {
    // POST /api/functions/:name -> { data }
    invoke: async (name, payload) => {
      const data = await request(`/functions/${name}`, { method: "POST", body: payload });
      return { data };
    },
  },

  integrations: {
    Core: {
      UploadFile: async ({ file }) => {
        const token = getToken();
        const form = new FormData();
        form.append("file", file);

        const res = await fetch(`${API_BASE}/upload`, {
          method: "POST",
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          body: form,
        });

        const data = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(data?.error || "Upload failed");
        }
        return data; // { file_url }
      },
    },
  },
};
