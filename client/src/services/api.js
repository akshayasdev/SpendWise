
import axios from "axios";

const API = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

API.interceptors.request.use((config) => {
  if (config.data instanceof FormData) {
    config.headers.delete("Content-Type");
  } else if (config.data && !(config.data instanceof FormData)) {
    config.headers.set("Content-Type", "application/json");
  }

  return config;
});

export default API;
