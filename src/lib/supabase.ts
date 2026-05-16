import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

const extra =
  (Constants.expoConfig?.extra as Record<string, string | undefined> | undefined) ?? {};

/** Metro 가 `process.env` 를 비우는 경우 `app.config.js` 의 `extra`(dotenv) 로 보강. 값은 trim. */
function env(name: string): string | undefined {
  const fromProcess = process.env[name];
  if (typeof fromProcess === 'string') {
    const t = fromProcess.trim();
    if (t !== '') return t.replace(/^['"]|['"]$/g, '');
  }
  const v = extra[name];
  if (typeof v === 'string') {
    const t = v.trim();
    if (t !== '') return t.replace(/^['"]|['"]$/g, '');
  }
  return undefined;
}

const supabaseUrl = env('EXPO_PUBLIC_SUPABASE_URL');
const supabaseAnonKey = env('EXPO_PUBLIC_SUPABASE_ANON_KEY');
export const googleWebClientId =
  env('EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID') ?? '';
export const googleAndroidClientId =
  env('EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID') ?? '';

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Supabase env 누락: EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_ANON_KEY를 .env에 설정하세요.',
  );
}

/**
 * 일부 브라우저/폴리필에서 PostgREST용 `apikey` 헤더가 실제 전송과 다르게 보이거나 빠지는 경우가 있어
 * 헤더를 보강하고, PostgREST가 허용하는 `apikey` 쿼리 파라미터도 `/rest/v1/` 요청에 붙인다.
 */
function createSupabaseFetch(origFetch: typeof fetch, baseUrlStr: string, anonKey: string): typeof fetch {
  let origin: string;
  try {
    origin = new URL(baseUrlStr).origin;
  } catch {
    return origFetch;
  }

  function withRestApikeyQuery(urlStr: string): string {
    try {
      const u = new URL(urlStr);
      if (!u.pathname.includes('/rest/v1')) return urlStr;
      if ((u.searchParams.get('apikey') ?? '').trim() === '') {
        u.searchParams.set('apikey', anonKey);
      }
      return u.href;
    } catch {
      return urlStr;
    }
  }

  return (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const urlStr =
      typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.href
          : (input as Request).url;
    const isSupabase = urlStr.startsWith(origin);

    if (!isSupabase) return origFetch(input as RequestInfo, init);

    const headerBag = (): Headers =>
      typeof input !== 'string' && !(input instanceof URL) && input instanceof Request
        ? new Headers((input as Request).headers)
        : new Headers();

    let headers = headerBag();
    if (init?.headers) new Headers(init.headers as HeadersInit).forEach((v, k) => headers.set(k, v));
    if ((headers.get('apikey') ?? '').trim() === '') {
      headers.set('apikey', anonKey);
    }

    const rewrittenUrl = withRestApikeyQuery(urlStr);

    if (typeof input === 'string' || input instanceof URL) {
      const finalUrl = rewrittenUrl !== urlStr ? rewrittenUrl : input;
      return origFetch(finalUrl, { ...(init ?? {}), headers });
    }

    const req = input as Request;
    const nextReq = new Request(rewrittenUrl !== urlStr ? rewrittenUrl : req.url, {
      method: req.method,
      headers,
      body: req.body,
      referrer: req.referrer,
      referrerPolicy: req.referrerPolicy,
      mode: req.mode,
      credentials: req.credentials,
      cache: req.cache,
      redirect: req.redirect,
      integrity: req.integrity,
      keepalive: req.keepalive,
      signal: init?.signal ?? req.signal,
    });
    return origFetch(nextReq);
  };
}

/**
 * 웹: RN AsyncStorage는 IndexedDB를 쓰며 Supabase GoTrue와 타이밍/동기화 이슈가 잘 난다.
 * 브라우저 OAuth 리다이렉트 후 세션은 localStorage에 두는 편이 안정적이다.
 *
 * OAuth redirect / Supabase Auth Site URL / Google Authorized redirect URIs는
 * 이 값과 동일해야 한다. 로컬 기본은 localhost:8081 (127.0.0.1과 origin 혼용 금지).
 */
/** 슬래시 없음. 배포 환경은 `.env`의 EXPO_PUBLIC_WEB_APP_ORIGIN 으로 지정 */
export const webAppOrigin = (env('EXPO_PUBLIC_WEB_APP_ORIGIN') || 'http://localhost:8081').replace(
  /\/$/,
  '',
);

/** signInWithOAuth 등에 넘기는 redirectTo (항상 trailing slash) */
export function getOAuthRedirectTo(): string {
  return `${webAppOrigin}/`;
}
const webLocalStorageAuth = {
  getItem: (key: string) => {
    if (typeof window === 'undefined') return Promise.resolve(null);
    try {
      return Promise.resolve(window.localStorage.getItem(key));
    } catch {
      return Promise.resolve(null);
    }
  },
  setItem: (key: string, value: string) => {
    if (typeof window === 'undefined') return Promise.resolve();
    try {
      window.localStorage.setItem(key, value);
    } catch {
      /* quota / private mode */
    }
    return Promise.resolve();
  },
  removeItem: (key: string) => {
    if (typeof window === 'undefined') return Promise.resolve();
    try {
      window.localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
    return Promise.resolve();
  },
};

const authStorage = Platform.OS === 'web' ? webLocalStorageAuth : AsyncStorage;

declare global {
  // eslint-disable-next-line no-var
  var __vnlotto_supabase__: SupabaseClient | undefined;
}

const authOptions =
  Platform.OS === 'web'
    ? ({
        persistSession: true,
        autoRefreshToken: true,
        storage: authStorage,
        /** URL의 ?code= / hash 토큰을 읽어 세션으로 교환 (OAuth 복귀 필수) */
        detectSessionInUrl: true,
        /** Supabase Hosted Google OAuth는 PKCE code flow */
        flowType: 'pkce',
      } as const)
    : ({
        persistSession: true,
        autoRefreshToken: true,
        storage: authStorage,
        detectSessionInUrl: false,
      } as const);

/** PostgREST: `apikey` 헤더 + `/rest/v1` 시 쿼리 `apikey` (일부 환경에서 헤더만으로 실패 보고 대응) */
const restClientOptions = {
  auth: authOptions,
  global: {
    fetch: createSupabaseFetch(
      typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : fetch,
      supabaseUrl,
      supabaseAnonKey,
    ),
    headers: {
      apikey: supabaseAnonKey,
    },
  },
} satisfies Parameters<typeof createClient>[2];

/**
 * 네이티브만 전역 재사용: HMR 후에도 GoTrue 클라이언트가 하나만 존재하도록 한다.
 * 웹(Expo)은 HMR이 남긴 구형 인스턴스(implicit/다른 저장소)를 붙잡아 세션을 못 읽는 버그가 있어
 * 모듈이 로드될 때마다 새 클라이언트를 쓴다(번들에서는 여전히 한 번만 실행됨).
 */
export const supabase: SupabaseClient =
  Platform.OS === 'web'
    ? createClient(supabaseUrl, supabaseAnonKey, restClientOptions)
    : (globalThis.__vnlotto_supabase__ ??
        createClient(supabaseUrl, supabaseAnonKey, restClientOptions));

if (Platform.OS !== 'web') {
  globalThis.__vnlotto_supabase__ = supabase;
}

/** GoTrue access_token 은 `xxxxx.yyyyy.zzzzz` JWT. 깨진 로컬 저장값 → PostgREST `PGRST301` */
export function isLikelyJwtAccessToken(token: string | undefined): boolean {
  if (!token || typeof token !== 'string') return false;
  const t = token.trim();
  const parts = t.split('.');
  return parts.length === 3 && parts.every((p) => p.length > 0);
}

export async function sanitizeStoredAuthSession(client: SupabaseClient): Promise<Session | null> {
  const { data } = await client.auth.getSession();
  const session = data.session;
  if (session && !isLikelyJwtAccessToken(session.access_token)) {
    if (typeof __DEV__ !== 'undefined' && __DEV__) {
      console.warn(
        '[auth] 로컬 세션의 access_token 이 JWT 가 아닙니다. 저장소를 비웁니다. (PGRST301 방지)',
      );
    }
    await client.auth.signOut({ scope: 'local' });
    return null;
  }
  return session ?? null;
}
