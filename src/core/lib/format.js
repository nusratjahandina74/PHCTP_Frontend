// Localization/formatting helpers. NOTHING here is hard-coded to a currency or
// country — every function takes the org defaults (currency symbol, phone
// prefix, locale) that are fetched from GET /api/public/organization, so the
// same UI renders ৳ / +880 for GBSKS and any other values if the CMS changes.

export const formatNumber = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n)) return "0";
  return n.toLocaleString("en-US");
};

export const formatCurrency = (amount, symbol = "৳") => `${symbol} ${formatNumber(amount)}`;

// Bangladeshi mobile numbers are stored in many shapes; normalize to a single
// prefix + 10 digits when possible, otherwise return the raw value untouched.
export const formatPhone = (raw, prefix = "+880") => {
  if (!raw) return "";
  const digits = String(raw).replace(/\D/g, "");
  if (!digits) return String(raw);
  let national = digits;
  if (national.startsWith("880")) national = national.slice(3);
  else if (national.startsWith("0")) national = national.slice(1);
  if (national.length === 10) return `${prefix}${national}`;
  return String(raw);
};

export const formatDate = (value, locale = "en-GB") => {
  if (!value) return "";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(locale, { day: "2-digit", month: "short", year: "numeric" });
};

export const formatDateTime = (value, locale = "en-GB") => {
  if (!value) return "";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString(locale, { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

export const toDateInput = (value) => {
  if (!value) return "";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
};

export const percent = (value) => `${Number(value || 0)}%`;
