/**
 * The iPhone app's client sign-in: a client has no account, only the private cabinet link the
 * agency sends them (`/portal/<token>`, one per person). In the app they paste it once and the
 * app keeps it on the phone, so the next launch opens their cabinet straight away. Several links
 * (several agencies, or several brands) are kept side by side. Nothing here reaches the server
 * beyond what opening the cabinet already sends.
 */
const STORAGE_KEY = "vedy.clientCabinets";

export interface SavedCabinet {
  token: string;
  clientName: string;
  agencyName: string | null;
}

/**
 * The token from whatever the client pasted: the whole link (any host — the token is what
 * counts, and only our own API is ever asked about it), the link without https://, or the bare
 * token. Null when nothing in it looks like a cabinet token.
 */
export function cabinetTokenFrom(input: string): string | null {
  const text = input.trim();
  const fromLink = text.match(/\/portal\/([A-Za-z0-9_-]+)/);
  if (fromLink) return fromLink[1];
  return /^[A-Za-z0-9_-]{16,}$/.test(text) ? text : null;
}

export function savedCabinets(): SavedCabinet[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as SavedCabinet[]) : [];
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item?.token === "string") : [];
  } catch {
    return [];
  }
}

/** Adds or refreshes a cabinet and puts it first: the first one is what the app opens on launch. */
export function rememberCabinet(cabinet: SavedCabinet): void {
  const rest = savedCabinets().filter((item) => item.token !== cabinet.token);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify([cabinet, ...rest]));
}

export function forgetCabinet(token: string): void {
  const rest = savedCabinets().filter((item) => item.token !== token);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(rest));
}
