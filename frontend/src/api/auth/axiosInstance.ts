import axios from "axios";

export const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

const AUTH_PATHS = [
  "/api/auth/signin",
  "/api/auth/signup",
  "/api/auth/2fa",
  "/api/auth/email",
  "/api/auth/gdpr",
  "/api/auth/session",
  "/api/auth/signout",
];

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url: string = error?.config?.url ?? "";
    const isAuthPath = AUTH_PATHS.some((p) => url.includes(p));

    if (status === 401 && !isAuthPath) {
      window.dispatchEvent(new Event("auth:unauthorized"));
    }
    return Promise.reject(error);
  },
);