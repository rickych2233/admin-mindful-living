const LOCAL_API_BASE_URL = import.meta.env?.VITE_LOCAL_API_BASE_URL || "http://localhost:3001";
const SERVER_API_BASE_URL =
  import.meta.env?.VITE_SERVER_API_BASE_URL ||
  (typeof window !== "undefined" && window.location.origin && window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1"
    ? window.location.origin
    : "https://admin.satyatech.org");
const USERS_API_PATH = import.meta.env?.VITE_USERS_API_PATH || "/api/users";
const CHAPTERS_API_PATH = import.meta.env?.VITE_CHAPTERS_API_PATH || "/api/chapters";
const ROLES_API_PATH = import.meta.env?.VITE_ROLES_API_PATH || "/api/roles";

// Detect if we're running in local development
const IS_LOCAL_HOST =
  typeof window !== "undefined" && (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");

// Use local API if explicitly set OR if in development mode and running locally
const USE_LOCAL_API = import.meta.env?.VITE_USE_LOCAL_API
  ? String(import.meta.env?.VITE_USE_LOCAL_API).toLowerCase() === "true"
  : Boolean(import.meta.env?.DEV && IS_LOCAL_HOST);

const API_BASE_URL = USE_LOCAL_API ? LOCAL_API_BASE_URL : SERVER_API_BASE_URL;

// Debug logging
console.log('[API Config] VITE_USE_LOCAL_API:', import.meta.env?.VITE_USE_LOCAL_API);
console.log('[API Config] USE_LOCAL_API:', USE_LOCAL_API);
console.log('[API Config] API_BASE_URL:', API_BASE_URL);
const CURRENT_ORIGIN = typeof window !== "undefined" ? window.location.origin : "";
const API_URL = import.meta.env?.VITE_API_URL || `${API_BASE_URL}/api`;
const USERS_API_URL = `${API_BASE_URL}${USERS_API_PATH}`;
const RELATIVE_USERS_API_PATH = "/api/users";
const CURRENT_ORIGIN_USERS_API_URL = CURRENT_ORIGIN ? `${CURRENT_ORIGIN}${RELATIVE_USERS_API_PATH}` : RELATIVE_USERS_API_PATH;

// Deduplicated fallback list - only use endpoints with /api prefix
const USERS_API_FALLBACKS = Array.from(
  new Set([
    RELATIVE_USERS_API_PATH,
    CURRENT_ORIGIN_USERS_API_URL,
    USERS_API_URL,
    `${API_BASE_URL}/api/users`,
    ...(!USE_LOCAL_API ? [`${SERVER_API_BASE_URL}/api/users`] : []),
  ])
);

const CHAPTERS_API_URL = `${API_BASE_URL}${CHAPTERS_API_PATH}`;
const RELATIVE_CHAPTERS_API_PATH = "/api/chapters";
const CURRENT_ORIGIN_CHAPTERS_API_URL = CURRENT_ORIGIN ? `${CURRENT_ORIGIN}${RELATIVE_CHAPTERS_API_PATH}` : RELATIVE_CHAPTERS_API_PATH;

const CHAPTERS_API_FALLBACKS = Array.from(
  new Set([
    RELATIVE_CHAPTERS_API_PATH,
    CURRENT_ORIGIN_CHAPTERS_API_URL,
    CHAPTERS_API_URL,
    `${API_BASE_URL}/api/chapters`,
    ...(!USE_LOCAL_API ? [`${SERVER_API_BASE_URL}/api/chapters`] : []),
  ])
);

const ROLES_API_URL = `${API_BASE_URL}${ROLES_API_PATH}`;
const RELATIVE_ROLES_API_PATH = "/api/roles";
const CURRENT_ORIGIN_ROLES_API_URL = CURRENT_ORIGIN ? `${CURRENT_ORIGIN}${RELATIVE_ROLES_API_PATH}` : RELATIVE_ROLES_API_PATH;

const ROLES_API_FALLBACKS = Array.from(
  new Set([
    RELATIVE_ROLES_API_PATH,
    CURRENT_ORIGIN_ROLES_API_URL,
    ROLES_API_URL,
    `${API_BASE_URL}/api/roles`,
    ...(!USE_LOCAL_API ? [`${SERVER_API_BASE_URL}/api/roles`] : []),
  ])
);

function getSectionsApiFallbacks(chapterId) {
  const encodedId = encodeURIComponent(String(chapterId));
  return CHAPTERS_API_FALLBACKS.map(
    (ep) => `${String(ep).replace(/\/+$/, "")}/${encodedId}/sections`
  );
}

export {
  LOCAL_API_BASE_URL,
  SERVER_API_BASE_URL,
  USERS_API_PATH,
  CHAPTERS_API_PATH,
  IS_LOCAL_HOST,
  USE_LOCAL_API,
  API_BASE_URL,
  API_URL,
  USERS_API_URL,
  USERS_API_FALLBACKS,
  CHAPTERS_API_URL,
  CHAPTERS_API_FALLBACKS,
  ROLES_API_PATH,
  ROLES_API_URL,
  ROLES_API_FALLBACKS,
  getSectionsApiFallbacks,
};

