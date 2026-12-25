import pageIndex from '../data/pageIndex.json';
import { sitePages } from '../data/sitePages';
import { readStorage, subscribeStorage, writeStored } from './storage';

export const CONSENT_KEY = 'oracle_measurement_consent_v1';
const MAX_AGE = 180 * 24 * 60 * 60 * 1000;
const ORIGIN = 'https://oraculoluzrey.com';
type Consent = 'accepted' | 'rejected' | 'unknown';
type Page = { title: string; canonicalPath?: string };
type EventName = 'daily_draw' | 'journey_start' | 'journey_step_complete' | 'journey_complete' | 'notebook_download' | 'notebook_preview' | 'card_share_open' | 'card_share' | 'card_download' | 'card_link_copy' | 'donation_click';
const events: readonly string[] = ['daily_draw', 'journey_start', 'journey_step_complete', 'journey_complete', 'notebook_download', 'notebook_preview', 'card_share_open', 'card_share', 'card_download', 'card_link_copy', 'donation_click'];
const pages = { ...sitePages, ...pageIndex } as Record<string, Page>;

export function parseConsent(raw: string | null, now = Date.now()): Consent {
  try {
    const value = JSON.parse(raw ?? 'null');
    return value?.version === 1 && ['accepted', 'rejected'].includes(value.choice) && Number.isFinite(value.time) && value.time <= now && now - value.time < MAX_AGE ? value.choice : 'unknown';
  } catch { return 'unknown'; }
}

// Never pass arbitrary URLs, document titles, search terms or user text to Google.
export function measurementPage(input: string): { path: string; page_location: string; page_title: string } {
  let path = input.split(/[?#]/, 1)[0].replace(/\/$/, '') || '/';
  try { path = decodeURI(path); } catch { path = '/404'; }
  const metadata = Object.hasOwn(pages, path) ? pages[path] : undefined;
  path = metadata ? metadata.canonicalPath ?? (path === '/spread' ? '/spread/knowledge' : path) : '/404';
  return { path, page_location: new URL(path, ORIGIN).href, page_title: metadata?.title ?? 'Página no encontrada' };
}

export function measurementReferrer(input: string): string {
  try {
    const url = new URL(input);
    if (!['http:', 'https:'].includes(url.protocol) || ['oraculoluzrey.com', 'www.oraculoluzrey.com', 'localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) return '';
    return `${url.origin}/`;
  } catch { return ''; }
}

export function measurementParams(name: string, params: Record<string, unknown> = {}): Record<string, string | number> | null {
  if (!events.includes(name)) return null;
  const result: Record<string, string | number> = {};
  if (name === 'journey_step_complete' && Number.isInteger(params.step) && Number(params.step) >= 1 && Number(params.step) <= 7) result.step = Number(params.step);
  if (['card_share', 'card_download'].includes(name) && ['portrait', 'story'].includes(String(params.format))) result.format = String(params.format);
  return result;
}

let measurementId = '';
let loading: Promise<void> | undefined;
let started = false;
let currentPath = '/';
let lastPage = '';
let activePageFields: Record<string, string> = {};
const listeners = new Set<() => void>();
const notify = () => listeners.forEach(listener => listener());
const choice = () => parseConsent(readStorage(CONSENT_KEY));
type GoogleWindow = Window & { dataLayer?: unknown[] };

function command(...args: unknown[]) {
  const target = window as GoogleWindow;
  target.dataLayer ??= [];
  // gtag's queue protocol uses an Arguments object, not a data-layer event object.
  void args;
  // eslint-disable-next-line prefer-rest-params -- Google tag's documented queue format.
  target.dataLayer.push(arguments);
}

function clearAnalyticsCookies() {
  for (const entry of document.cookie.split(';')) {
    const name = entry.trim().split('=')[0];
    if (!/^_ga(?:_|$)/.test(name)) continue;
    const host = location.hostname.split('.');
    const domains = ['', ...host.map((_, index) => `; Domain=${host.slice(index).join('.')}`), ...host.map((_, index) => `; Domain=.${host.slice(index).join('.')}`)];
    for (const domain of domains) document.cookie = `${name}=; Max-Age=0; Path=/${domain}; SameSite=Lax`;
  }
}

function synchronizeConsent() {
  notify();
  if (!measurementId) return;
  if (choice() !== 'accepted') {
    Reflect.set(window, `ga-disable-${measurementId}`, true);
    clearAnalyticsCookies();
    if (started) {
      // Fully unload the third-party runtime; don't send cookieless denied pings.
      started = false;
      window.location.reload();
    }
    return;
  }
  if (started) return;
  started = true;
  Reflect.set(window, `ga-disable-${measurementId}`, false);
  command('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  command('consent', 'update', { analytics_storage: 'granted' });
  command('js', new Date());
  const page = measurementPage(currentPath);
  const fields = { page_location: page.page_location, page_title: page.page_title, page_referrer: measurementReferrer(document.referrer) };
  command('set', fields);
  // Route fields live in the global/event scope, so the initial config cannot
  // override them after a client-side navigation.
  command('config', measurementId, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false, cookie_expires: 15552000, cookie_update: false });
  const script = document.createElement('script');
  script.id = 'oracle-analytics';
  script.async = true;
  script.referrerPolicy = 'no-referrer';
  script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
  document.head.append(script);
  lastPage = '';
  recordPage(currentPath);
}

export function initializeMeasurement(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  loading ??= (async () => {
    try {
      const response = await fetch('/measurement.json', { cache: 'no-store', signal: AbortSignal.timeout(8000) });
      if (!response.ok) return;
      const config = await response.json();
      // Account-side automatic tracking must be disabled before activation.
      if (!/^G-[A-Z0-9]{6,20}$/.test(config.measurementId) || config.enhancedMeasurementDisabled !== true) return;
      measurementId = config.measurementId;
      subscribeStorage(synchronizeConsent);
      window.setInterval(synchronizeConsent, 60000);
      synchronizeConsent();
    } catch { /* Missing config, offline use and blockers must not break the site. */ }
  })();
  return loading;
}

export function subscribeMeasurement(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
export const measurementSnapshot = (): string => `${measurementId ? 'enabled' : 'disabled'}:${choice()}`;
export const measurementServerSnapshot = (): string => 'disabled:unknown';
export function setMeasurementConsent(value: 'accepted' | 'rejected'): void {
  writeStored(CONSENT_KEY, { version: 1, choice: value, time: Date.now() });
}

export function recordPage(path: string): void {
  currentPath = path;
  if (!started || choice() !== 'accepted') return;
  const page = measurementPage(path);
  if (lastPage === page.path) return;
  const fields = { page_location: page.page_location, page_title: page.page_title, page_referrer: lastPage ? new URL(lastPage, ORIGIN).href : measurementReferrer(document.referrer) };
  lastPage = page.path;
  activePageFields = fields;
  command('set', fields);
  command('event', 'page_view', { ...fields, send_to: measurementId });
}

export function measure(name: EventName, params: Record<string, unknown> = {}): void {
  if (!started || choice() !== 'accepted') return;
  const safeParams = measurementParams(name, params);
  if (safeParams) command('event', name, { ...activePageFields, ...safeParams, send_to: measurementId });
}
