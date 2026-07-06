import axios from "axios";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "https://backend.kamalhousing.com/api";

// Frontend cookie for token (first-party on admin domain so it persists across refresh)
const AUTH_COOKIE_NAME = "auth_token";
const AUTH_COOKIE_MAX_AGE_SEC = 60 * 60; // 1h

function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp("(^| )" + name + "=([^;]+)"));
  return match ? decodeURIComponent(match[2]) : null;
}

export function setAuthCookie(token: string): void {
  if (typeof document === "undefined") return;
  const isProd = typeof window !== "undefined" && window.location?.protocol === "https:";
  let cookie = `${AUTH_COOKIE_NAME}=${encodeURIComponent(token)}; path=/; max-age=${AUTH_COOKIE_MAX_AGE_SEC}`;
  if (isProd) cookie += "; Secure";
  cookie += "; SameSite=Lax";
  document.cookie = cookie;
}

export function clearAuthCookie(): void {
  if (typeof document === "undefined") return;
  document.cookie = `${AUTH_COOKIE_NAME}=; path=/; max-age=0`;
}

// Create axios instance with credentials
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  // withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request: send credentials + Bearer token from frontend cookie (so auth works across refresh)
apiClient.interceptors.request.use(
  (config) => {
    const token = getCookie(AUTH_COOKIE_NAME);
    if (token) config.headers.Authorization = `Bearer ${token}`;
    // When sending FormData, omit Content-Type so axios sets multipart/form-data with boundary.
    // Otherwise the default application/json breaks file upload and backend won't see req.file.
    if (config.data instanceof FormData) {
      delete config.headers["Content-Type"];
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// Response: on 401 redirect to admin login
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof window !== "undefined") {
      const currentPath = window.location.pathname;
      // Don't redirect if already on login page
      if (currentPath !== "/admin/login") {
        window.location.href = "/admin/login";
      }
    }
    return Promise.reject(error);
  },
);

// Properties API – supports FormData (for file uploads) or JSON
export const propertiesAPI = {
  getAll: () => apiClient.get("/property/fetch"),
  getPaginated: (params?: { page?: number; limit?: number; [key: string]: any }) =>
    apiClient.get("/property/fetch", { params }),
  create: (data: FormData | Record<string, unknown>) =>
    apiClient.post("/property/create", data),
  update: (data: FormData | (Record<string, unknown> & { id: string })) => {
    if (data instanceof FormData) {
      const id = data.get("id") as string;
      if (!id) return Promise.reject(new Error("ID is required for update"));
      return apiClient.post(`/property/update/${id}`, data);
    }
    const { id, ...updateData } = data;
    if (!id) return Promise.reject(new Error("ID is required for update"));
    return apiClient.post(`/property/update/${id}`, updateData);
  },
  delete: () =>
    Promise.reject(new Error("Property deletion is not supported by the backend")),
};

// Cities API - REMOVED: Cities endpoint doesn't exist, use localities instead
// Amenities API - REMOVED: Amenities are stored directly in properties table as amenity_ids array

// Localities API
export const localitiesAPI = {
  getAll: () => {
    return apiClient.get("/localities/fetch");
  },
  getPaginated: (params: { page?: number; limit?: number }) => {
    return apiClient.get("/localities/pagination", { params });
  },
  create: (data: any) => {
    const formattedData = {
      name: data.name || "",
      slug: data.slug || "",
      state: data.state || "",
      description: data.description || "",
      featured_image: data.featured_image || "",
      is_active: data.is_active ?? true,
      properties_count: data.properties_count ?? 0,
      meta_title: data.meta_title || "",
      meta_description: data.meta_description || "",
    };
    return apiClient.post("/localities/create", formattedData);
  },
  update: (data: any) => {
    const { id, ...updateData } = data;
    if (!id) {
      return Promise.reject(new Error("ID is required for update"));
    }
    // Use PUT directly (POST route doesn't exist in backend)
    return apiClient.put(`/localities/update/${id}`, updateData);
  },
  delete: (id: string) => {
    if (!id) {
      return Promise.reject(new Error("ID is required for delete"));
    }
    return apiClient.delete(`/localities/delete/${id}`);
  },
};

// Blogs API
export const blogsAPI = {
  getAll: (params?: { id?: string; slug?: string }) =>
    apiClient.get("/blogs/get", { params }),
  getPaginated: (params: {
    page?: number;
    limit?: number;
    domain?: string;
    author?: string;
    category_id?: string;
    is_featured?: boolean;
    is_published?: boolean;
    sort_by?: "created_at" | "published_at" | "views_count" | "reading_time";
    sort_order?: "ASC" | "DESC";
  }) =>
    apiClient.get("/blogs/pagination", { params }),
  create: (data: FormData | Record<string, unknown>) =>
    data instanceof FormData
      ? apiClient.post("/blogs/create", data)
      : apiClient.post("/blogs/create", data),
  update: (id: string, data: FormData | Record<string, unknown>) =>
    apiClient.put(`/blogs/update/${id}`, data),
  delete: (id: string) => apiClient.delete(`/blogs/delete/${id}`),
  getCategories: () => apiClient.get("/blogs/get/category"),
  getCategoriesPaginated: (params: { page?: number; limit?: number }) =>
    apiClient.get("/blogs/category/pagination", { params }),
  createCategory: (data: any) => apiClient.post("/blogs/create/category", data),
  updateCategory: (id: string, data: any) =>
    apiClient.post(`/blogs/update/category/${id}`, data),
  updateCategoryActive: (id: string, isActive: boolean) =>
    apiClient.post(`/blogs/update/category/isactive/${id}`, { is_active: isActive }),
  deleteCategory: (id: string) =>
    apiClient.delete(`/blogs/delete/category/${id}`),
};

// Inquiries API
// NOTE: Inquiries router exists but may not be registered in backend server.js
export const inquiriesAPI = {
  getAll: () =>
    apiClient.get("/inquiries/fetchAll").catch((error) => {
      if (error.response?.status === 404) {
        return { data: { success: true, data: [] } };
      }
      throw error;
    }),
  getPaginated: (params: { page?: number; domain?: string }) => {
    const queryParams = new URLSearchParams();
    if (params.page !== undefined) {
      queryParams.append('page', params.page.toString());
    }
    if (params.domain) {
      queryParams.append("domain", params.domain);
    }
    const queryString = queryParams.toString();
    const url = `/inquiries/fetch/pagination${queryString ? `?${queryString}` : ''}`;
    return apiClient
      .get(url)
      .catch((error) => {
        if (error.response?.status === 404) {
          return {
            data: {
              success: true,
              data: [],
              pagination: { total: 0, totalPages: 0, page: 1, limit: 10 },
            },
          };
        }
        throw error;
      });
  },
  create: (data: any) => apiClient.post("/inquiries/create", data),
  delete: (idOrIds: string | string[]) => {
    const ids = Array.isArray(idOrIds) ? idOrIds : [idOrIds];
    return apiClient.delete("/inquiries/delete", { data: { ids } });
  },
};

// Auth API – backend base path is /api/user (see server.js)
export const authAPI = {
  signIn: (data: { email: string; password: string }) =>
    apiClient.post("/user/sign-in", {
      email: data.email,
      encrypted_password: data.password,
    }),
  checkAuth: () => apiClient.get("/user/checkAuth"),
  logout: () => apiClient.get("/user/logout"),
};

export default apiClient;

/** Get a user-facing message from an API/thunk error (Axios or serialized). */
export function getApiErrorMessage(error: unknown, fallback = "Something went wrong"): string {
  if (error && typeof error === "object") {
    const e = error as {
      response?: {
        data?: string | { message?: string | string[]; detail?: string; error?: string; msg?: string };
      };
      message?: string;
    };
    const data = e.response?.data;
    const msg: string | string[] | undefined =
      typeof data === "object" && data !== null
        ? (data.message ?? data.detail ?? data.error ?? data.msg)
        : typeof data === "string"
          ? data
          : e.message;
    if (typeof msg === "string") return msg;
    if (Array.isArray(msg)) return msg.join(". ");
  }
  return typeof error === "string" ? error : fallback;
}
