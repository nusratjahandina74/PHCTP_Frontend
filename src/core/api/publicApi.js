import axios from "axios";
import { API_BASE_URL } from "../../api/baseUrl.js";

// Public (unauthenticated) website API — /api/public/*.
// No auth header, no cookies required; used by the NGO landing site and by the
// public QR verification pages.
const pub = axios.create({
  baseURL: `${API_BASE_URL}/public`,
  headers: { "Content-Type": "application/json" },
  timeout: 60000,
});

export default pub;
