// Client-safe money helpers. Amounts are integer minor units carried as strings; no float arithmetic.
const SYMBOLS: Record<string, string> = { USD: "$", EUR: "€", GBP: "£", CAD: "CA$", AUD: "A$", CHF: "CHF ", NGN: "₦", JPY: "¥", CNY: "CN¥", HKD: "HK$", SGD: "S$" };
export const CURRENCY_LIST = ["USD"] as const;
/** Only one currency is offered; it is stored internally as the "USD" ledger code. */
export const OPEN_CURRENCIES = [{ code: "USD", name: "US Dollar" }] as const;

/** Currencies the admin can pick as the site-wide display currency. */
export const SITE_CURRENCIES = [
  { code: "USD", name: "US Dollar", plural: "US Dollars" },
  { code: "EUR", name: "Euro", plural: "Euros" },
  { code: "GBP", name: "British Pound", plural: "British Pounds" },
] as const;
export type SiteCurrency = (typeof SITE_CURRENCIES)[number]["code"];

// The ledger keeps its internal "USD" base code and base amounts. Every amount is shown in the
// admin-chosen site currency, converted at the admin-set rate (1 base unit = rate site units).
// Amounts typed by people are in the site currency and converted back to base on the server.
const RATE_SCALE = 1_000_000n;
let siteCurrency: SiteCurrency = "USD";
let rateScaled = RATE_SCALE;
export function setSiteCurrency(code: string | null | undefined, rate?: number | null) {
  if (!SITE_CURRENCIES.some((c) => c.code === code)) return;
  siteCurrency = code as SiteCurrency;
  const scaled = code === "USD" || !rate || !Number.isFinite(rate) || rate <= 0 ? RATE_SCALE : BigInt(Math.round(rate * 1_000_000));
  rateScaled = scaled > 0n ? scaled : RATE_SCALE;
}
export function getSiteCurrency(): SiteCurrency {
  return siteCurrency;
}
export function getSiteRate(): number {
  return Number(rateScaled) / 1_000_000;
}
/** Round-half-away-from-zero integer division. */
function divRound(n: bigint, d: bigint): bigint {
  const neg = n < 0n;
  const a = neg ? -n : n;
  const q = (a * 2n + d) / (2n * d);
  return neg ? -q : q;
}
const isBase = (code?: string | null) => !code || code === "USD";
/** Stored base minor units -> site-currency minor units. */
export function toDisplayMinor(base: string | bigint, code?: string | null): bigint {
  const v = typeof base === "bigint" ? base : BigInt(base || "0");
  return isBase(code) ? divRound(v * rateScaled, RATE_SCALE) : v;
}
/** Site-currency minor units typed by a person -> stored base minor units. */
export function toBaseMinor(display: string | bigint, code?: string | null): bigint {
  const v = typeof display === "bigint" ? display : BigInt(display || "0");
  return isBase(code) ? divRound(v * RATE_SCALE, rateScaled) : v;
}
/** Display code for a stored currency code: the internal ledger code maps to the site currency. */
export function cc(code?: string | null): string {
  return isBase(code) ? siteCurrency : code!;
}
export function currencyName(code?: string | null, plural = false): string {
  const c = SITE_CURRENCIES.find((x) => x.code === cc(code));
  return c ? (plural ? c.plural : c.name) : cc(code);
}
/** Account names that start with a site currency name (e.g. "US Dollar Checking") follow the current site currency. */
const NAME_PREFIX = new RegExp(`^(${SITE_CURRENCIES.map((c) => c.name).join("|")})(?=\\s|$)`);
export function accountDisplayName(name: string): string {
  return typeof name === "string" ? name.replace(NAME_PREFIX, currencyName("USD")) : name;
}
export function currencySymbol(code?: string | null): string {
  return SYMBOLS[cc(code)] ?? cc(code) + " ";
}

/** Formats stored base minor units in the site currency; pass raw for amounts already in site currency. */
export function formatMinor(minor: string | bigint, currency: string, opts: { signed?: boolean; raw?: boolean } = {}) {
  const v = opts.raw ? (typeof minor === "bigint" ? minor : BigInt(minor || "0")) : toDisplayMinor(minor, currency);
  const neg = v < 0n;
  const abs = neg ? -v : v;
  const whole = (abs / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const frac = (abs % 100n).toString().padStart(2, "0");
  const sign = neg ? "-" : opts.signed && v > 0n ? "+" : "";
  return `${sign}${currencySymbol(currency)}${whole}.${frac}`;
}

/** Plain decimal string without symbol in the site currency, for CSV and form defaults. */
export function minorToDecimal(minor: string, currency?: string) {
  if (!minor) return "";
  const v = toDisplayMinor(minor, currency);
  const neg = v < 0n;
  const abs = neg ? -v : v;
  return `${neg ? "-" : ""}${abs / 100n}.${(abs % 100n).toString().padStart(2, "0")}`;
}

/** For charts only (display scaling). */
export function minorToChartNumber(minor: string) {
  return Number(toDisplayMinor(minor || "0")) / 100;
}

export function maskNumber(n: string) {
  return `•••• ${n.slice(-4)}`;
}

export const statusTone: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  active: "default", restricted: "secondary", frozen: "destructive", closed: "outline",
};

export function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
}

/** Customer-facing label + classes for a txn status; posted shows direction instead of "Completed". */
export function txnStatusBadge(status: string, amount: string) {
  if (status === "posted") return amount.startsWith("-")
    ? { label: "Sent", className: "border-transparent bg-destructive/15 text-destructive" }
    : { label: "Received", className: "border-transparent bg-primary/15 text-primary" };
  if (status === "pending") return { label: "Pending", className: "border-transparent bg-secondary text-secondary-foreground" };
  return { label: "Cancelled", className: "border-transparent bg-muted text-muted-foreground" };
}
