import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    env: {
      NODE_ENV: "test",
      PORT: "4000",
      DATABASE_URL: "postgresql://test:test@localhost:5432/test",
      CARBON_API_BASE_URL: "https://api.carbonintensity.org.uk",
      CORS_ORIGIN: "http://localhost:5173",
    },
  },
});