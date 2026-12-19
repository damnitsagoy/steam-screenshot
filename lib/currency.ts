/**
 * Steam store regions we can price in. Steam returns every price in
 * hundredths of the local unit (Rp 245.999 → 24599900, ¥3,400 → 340000).
 */
export const REGIONS: Record<string, { currency: string; locale: string; label: string }> = {
  ID: { currency: "IDR", locale: "id-ID", label: "Indonesia (Rp)" },
  US: { currency: "USD", locale: "en-US", label: "United States ($)" },
  GB: { currency: "GBP", locale: "en-GB", label: "United Kingdom (£)" },
  DE: { currency: "EUR", locale: "de-DE", label: "Euro area (€)" },
  JP: { currency: "JPY", locale: "ja-JP", label: "Japan (¥)" },
  KR: { currency: "KRW", locale: "ko-KR", label: "Korea (₩)" },
  SG: { currency: "SGD", locale: "en-SG", label: "Singapore (S$)" },
  MY: { currency: "MYR", locale: "ms-MY", label: "Malaysia (RM)" },
  PH: { currency: "PHP", locale: "en-PH", label: "Philippines (₱)" },
  TH: { currency: "THB", locale: "th-TH", label: "Thailand (฿)" },
  VN: { currency: "VND", locale: "vi-VN", label: "Vietnam (₫)" },
  IN: { currency: "INR", locale: "en-IN", label: "India (₹)" },
  AU: { currency: "AUD", locale: "en-AU", label: "Australia (A$)" },
  CA: { currency: "CAD", locale: "en-CA", label: "Canada (C$)" },
  BR: { currency: "BRL", locale: "pt-BR", label: "Brazil (R$)" },
  MX: { currency: "MXN", locale: "es-MX", label: "Mexico (Mex$)" },
  PL: { currency: "PLN", locale: "pl-PL", label: "Poland (zł)" },
  CN: { currency: "CNY", locale: "zh-CN", label: "China (¥)" },
};

const EURO = new Set(["AT", "BE", "CY", "EE", "ES", "FI", "FR", "GR", "HR", "IE", "IT", "LT", "LU", "LV", "MT", "NL", "PT", "SI", "SK"]);

/** Normalise any 2-letter country code to one of REGIONS (euro countries price like DE). */
export function pickRegion(raw: string | null | undefined): string {
  const cc = (raw ?? "").toUpperCase();
  if (REGIONS[cc]) return cc;
  if (EURO.has(cc)) return "DE";
  return "US";
}

export function formatMoney(hundredths: number, cc: string): string {
  const r = REGIONS[cc] ?? REGIONS.US;
  const value = hundredths / 100;
  const noDecimals = value >= 1000 || ["IDR", "JPY", "KRW", "VND"].includes(r.currency);
  return new Intl.NumberFormat(r.locale, {
    style: "currency",
    currency: r.currency,
    maximumFractionDigits: noDecimals ? 0 : 2,
    minimumFractionDigits: noDecimals ? 0 : 2,
  }).format(value);
}
