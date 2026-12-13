import axios from "axios";

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:3001/api",
  headers: { "Content-Type": "application/json" },
  timeout: 10_000,
});

export const setBearerToken = (token: string | null) => {
  if (token) {
    http.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete http.defaults.headers.common.Authorization;
  }
};

export const errorMessage = (cause: unknown, fallback: string): string => {
  if (axios.isAxiosError<{ error?: string }>(cause)) {
    return cause.response?.data?.error ?? fallback;
  }
  return cause instanceof Error ? cause.message : fallback;
};
