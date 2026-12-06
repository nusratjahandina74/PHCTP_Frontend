import { createContext, useContext, useEffect, useMemo, useState } from "react";
import publicApi from "../api/publicApi.js";
import { formatCurrency, formatPhone, formatDate, formatDateTime, formatNumber } from "../lib/format.js";

// ---------------------------------------------------------------------------
// Organization config (currency symbol, phone prefix, locale) fetched from the
// public API. Every portal and the public site wrap themselves in this provider
// so the ৳ / BDT / +880 defaults are DATA, never hard-coded (owner constraint 3).
// ---------------------------------------------------------------------------

const FALLBACK = {
  name: "Glory Bandhu Protim Samaj Kallayan Sangstha",
  shortName: "GBSKS",
  tagline: "",
  defaultCurrency: "BDT",
  currencySymbol: "৳",
  defaultPhonePrefix: "+880",
  defaultLocale: "en-GB",
};

const OrgConfigContext = createContext(null);

export function OrgConfigProvider({ children }) {
  const [org, setOrg] = useState(FALLBACK);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    publicApi
      .get("/organization")
      .then(({ data }) => {
        if (alive && data?.organization) setOrg({ ...FALLBACK, ...data.organization });
      })
      .catch(() => { /* keep the fallback — the UI must never crash on a cold backend */ })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const value = useMemo(() => {
    const symbol = org.currencySymbol || "৳";
    const prefix = org.defaultPhonePrefix || "+880";
    const locale = org.defaultLocale || "en-GB";
    return {
      org,
      loading,
      currencySymbol: symbol,
      currency: org.defaultCurrency || "BDT",
      phonePrefix: prefix,
      locale,
      // Bound formatters — components call these instead of importing raw helpers.
      money: (amount) => formatCurrency(amount, symbol),
      phone: (raw) => formatPhone(raw, prefix),
      date: (value) => formatDate(value, locale),
      dateTime: (value) => formatDateTime(value, locale),
      number: formatNumber,
    };
  }, [org, loading]);

  return <OrgConfigContext.Provider value={value}>{children}</OrgConfigContext.Provider>;
}

export const useOrgConfig = () => useContext(OrgConfigContext) || {
  ...FALLBACK,
  currencySymbol: FALLBACK.currencySymbol,
  phonePrefix: FALLBACK.defaultPhonePrefix,
  money: (a) => formatCurrency(a, FALLBACK.currencySymbol),
  phone: (p) => formatPhone(p, FALLBACK.defaultPhonePrefix),
  date: (d) => formatDate(d, "en-GB"),
  dateTime: (d) => formatDateTime(d, "en-GB"),
  number: formatNumber,
};

export const useFormat = useOrgConfig;
