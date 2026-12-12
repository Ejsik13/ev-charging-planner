const rawApiUrl = import.meta.env.VITE_API_URL?.trim();

if (!rawApiUrl && import.meta.env.PROD) {
  throw new Error("VITE_API_URL environment variable is not configured");
}

export const API_BASE_URL = (rawApiUrl || "http://localhost:4000").replace(
  /\/+$/,
  "",
);
