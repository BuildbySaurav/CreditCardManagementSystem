import { createClient } from '@supabase/supabase-js';

const HEADER_NAME_REGEX = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/;
const PRINTABLE_ASCII_REGEX = /^[\x21-\x7E]+$/;

function hasControlChar(value) {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

function hasNonLatin1Char(value) {
  for (let i = 0; i < value.length; i++) {
    if (value.charCodeAt(i) > 0xff) return true;
  }
  return false;
}

function stripWhitespaceAndControl(value) {
  let out = '';
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    const ch = value[i];
    if (code <= 0x1f || code === 0x7f || /\s/.test(ch)) continue;
    out += ch;
  }
  return out;
}

/**
 * Strips BOM, surrounding quotes, and accidental whitespace/newlines from env vars.
 * Valid Supabase URLs and API keys never contain whitespace, quotes, or control chars.
 */
export function sanitizeEnvValue(raw) {
  if (typeof raw !== 'string') return '';
  let cleaned = raw.replace(/^\uFEFF/, '').trim();
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'"))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  return stripWhitespaceAndControl(cleaned);
}

/**
 * Validates sanitized VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY values
 * without exposing any secret value in logs or diagnostics.
 */
export function validateSupabaseConfig(rawUrl, rawKey) {
  const sanitizedUrl = sanitizeEnvValue(rawUrl);
  const sanitizedKey = sanitizeEnvValue(rawKey);
  const urlWasModified = typeof rawUrl === 'string' && rawUrl !== sanitizedUrl;
  const keyWasModified = typeof rawKey === 'string' && rawKey !== sanitizedKey;

  let urlValid = false;
  let urlOrigin = '';
  let issue = '';

  if (!sanitizedUrl || sanitizedUrl === 'undefined' || sanitizedUrl === 'null') {
    issue = 'VITE_SUPABASE_URL is missing or undefined.';
  } else if (sanitizedUrl.includes('your-project-id')) {
    issue = 'VITE_SUPABASE_URL still contains the placeholder value.';
  } else {
    try {
      const parsed = new URL(sanitizedUrl);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        issue = 'VITE_SUPABASE_URL must use http:// or https://.';
      } else if (!parsed.hostname) {
        issue = 'VITE_SUPABASE_URL is missing a valid hostname.';
      } else {
        urlValid = true;
        urlOrigin = parsed.origin;
      }
    } catch {
      issue = 'VITE_SUPABASE_URL is not a valid URL.';
    }
  }

  let keyValid = false;
  if (!sanitizedKey || sanitizedKey === 'undefined' || sanitizedKey === 'null') {
    issue = issue || 'VITE_SUPABASE_ANON_KEY is missing or undefined.';
  } else if (sanitizedKey.includes('your-supabase-anon')) {
    issue = issue || 'VITE_SUPABASE_ANON_KEY still contains the placeholder value.';
  } else if (!PRINTABLE_ASCII_REGEX.test(sanitizedKey)) {
    issue =
      issue ||
      'VITE_SUPABASE_ANON_KEY contains invalid characters (whitespace, newlines, or non-ASCII characters).';
  } else {
    keyValid = true;
  }

  return {
    supabaseUrl: urlOrigin || sanitizedUrl.replace(/\/+$/, ''),
    supabaseAnonKey: sanitizedKey,
    isConfigured: urlValid && keyValid,
    diagnostics: {
      hasUrl: Boolean(sanitizedUrl),
      hasKey: Boolean(sanitizedKey),
      urlValid,
      urlOrigin,
      keyValid,
      urlWasModified,
      keyWasModified,
      issue,
    },
  };
}

function normalizeHeaderEntries(rawHeaders) {
  if (!rawHeaders) return [];
  if (typeof Headers !== 'undefined' && rawHeaders instanceof Headers) {
    return Array.from(rawHeaders.entries());
  }
  if (Array.isArray(rawHeaders)) {
    return rawHeaders;
  }
  if (typeof rawHeaders === 'object') {
    return Object.entries(rawHeaders);
  }
  throw new TypeError('Invalid request headers container.');
}

/**
 * Wraps global fetch with strict URL, RequestInit, and header validation so
 * malformed values fail with actionable, non-secret diagnostics.
 */
export function createValidatedFetch(baseFetch) {
  return async (input, init) => {
    const fetchImpl =
      baseFetch ||
      (typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : null);

    if (!fetchImpl) {
      throw new Error('Browser fetch API is unavailable in this environment.');
    }

    const rawUrl =
      typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.toString()
          : input?.url;

    if (typeof rawUrl !== 'string' || !rawUrl || hasControlChar(rawUrl)) {
      console.error('[CCMS][fetch] Rejected malformed request URL.');
      throw new TypeError('Invalid request URL for Supabase fetch.');
    }

    let parsedUrl;
    try {
      parsedUrl = new URL(rawUrl);
    } catch {
      console.error('[CCMS][fetch] Failed to parse request URL.');
      throw new TypeError('Malformed request URL for Supabase fetch.');
    }

    const cleanInit = {};
    if (init && typeof init === 'object') {
      for (const [optKey, optVal] of Object.entries(init)) {
        if (optVal !== undefined && optKey !== 'headers') {
          cleanInit[optKey] = optVal;
        }
      }

      if (init.headers !== undefined) {
        const sanitizedHeaders = new Headers();
        for (const [headerName, rawValue] of normalizeHeaderEntries(init.headers)) {
          const name = String(headerName ?? '').trim();
          if (!name || !HEADER_NAME_REGEX.test(name)) {
            console.error('[CCMS][fetch] Rejected invalid HTTP header name:', name || '(empty)');
            throw new TypeError(`Invalid HTTP header name "${name}".`);
          }
          if (rawValue === undefined || rawValue === null) {
            continue;
          }
          const rawStr = String(rawValue);
          if (hasControlChar(rawStr) || hasNonLatin1Char(rawStr)) {
            console.error('[CCMS][fetch] Rejected invalid HTTP header value for:', name);
            throw new TypeError(`Invalid HTTP header value for "${name}".`);
          }
          sanitizedHeaders.set(name, rawStr.trim());
        }
        cleanInit.headers = sanitizedHeaders;
      }
    }

    try {
      return await fetchImpl(input, cleanInit);
    } catch (err) {
      console.error('[CCMS][fetch] Transport error:', {
        method: cleanInit.method || 'GET',
        endpoint: `${parsedUrl.origin}${parsedUrl.pathname}`,
        headerKeys:
          cleanInit.headers instanceof Headers ? Array.from(cleanInit.headers.keys()) : [],
        initKeys: Object.keys(cleanInit),
        errorName: err?.name || 'Error',
        errorMessage: err?.message || 'Unknown fetch error',
      });
      throw err;
    }
  };
}

const config = validateSupabaseConfig(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);

export const supabaseUrl = config.supabaseUrl;
export const supabaseConfigDiagnostics = config.diagnostics;
export const isSupabaseConfigured = config.isConfigured;

if (config.diagnostics.urlWasModified || config.diagnostics.keyWasModified) {
  console.warn('[CCMS][supabase] Sanitized whitespace, quotes, or control characters from Supabase env config.');
}

if (!isSupabaseConfigured) {
  console.warn('[CCMS][supabase] Client not configured:', config.diagnostics);
} else if (import.meta.env.DEV) {
  console.info('[CCMS][supabase] Client initialized:', {
    urlValid: config.diagnostics.urlValid,
    urlOrigin: config.diagnostics.urlOrigin,
    keyValid: config.diagnostics.keyValid,
  });
}

export const supabase = isSupabaseConfigured
  ? createClient(config.supabaseUrl, config.supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
      global: {
        fetch: createValidatedFetch(),
      },
    })
  : null;

export function assertSupabaseConfigured() {
  if (!supabase) {
    throw new Error(
      config.diagnostics.issue ||
        'Supabase is not configured. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file.'
    );
  }
}
