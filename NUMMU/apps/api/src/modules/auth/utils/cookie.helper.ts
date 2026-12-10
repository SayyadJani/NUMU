import { type Request, type Response } from 'express';

export const ACCESS_TOKEN_COOKIE = 'numu_access_token';
export const REFRESH_TOKEN_COOKIE = 'numu_refresh_token';

export const ADMIN_ACCESS_TOKEN_COOKIE = 'numu_admin_access_token';
export const ADMIN_REFRESH_TOKEN_COOKIE = 'numu_admin_refresh_token';

export type NumuAppScope = 'admin' | 'web';

export function resolveAppScope(req: Request): NumuAppScope {
  const header = req.headers['x-numu-app'];
  const val = Array.isArray(header) ? header[0] : header;
  return val?.toLowerCase() === 'admin' ? 'admin' : 'web';
}

export function getCookieNamesForScope(scope: NumuAppScope) {
  if (scope === 'admin') {
    return {
      access: ADMIN_ACCESS_TOKEN_COOKIE,
      refresh: ADMIN_REFRESH_TOKEN_COOKIE,
    };
  }
  return {
    access: ACCESS_TOKEN_COOKIE,
    refresh: REFRESH_TOKEN_COOKIE,
  };
}

export function getCookieOptions(isProduction: boolean, path: string, maxAgeMs: number) {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax' as const,
    path,
    maxAge: maxAgeMs,
  };
}

export function setAuthCookies(
  res: Response,
  accessToken: string,
  refreshToken?: string,
  scope: NumuAppScope = 'web',
): void {
  const isProd = process.env['NODE_ENV'] === 'production' || process.env['COOKIE_SECURE'] === 'true';
  const names = getCookieNamesForScope(scope);

  // 15 minutes for access token (path = /)
  res.cookie(
    names.access,
    accessToken,
    getCookieOptions(isProd, '/', 15 * 60 * 1000),
  );

  // 7 days for refresh token (scoped to /api/v1/auth so it is not sent on every general API call)
  if (refreshToken) {
    res.cookie(
      names.refresh,
      refreshToken,
      getCookieOptions(isProd, '/api/v1/auth', 7 * 24 * 60 * 60 * 1000),
    );
    // Clear any legacy root-path refresh cookie so there is no duplicate cookie ambiguity
    res.cookie(names.refresh, '', {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    });
  }
}

export function clearAuthCookies(res: Response, scope: NumuAppScope = 'web'): void {
  const isProd = process.env['NODE_ENV'] === 'production' || process.env['COOKIE_SECURE'] === 'true';
  const names = getCookieNamesForScope(scope);

  res.cookie(names.access, '', {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });

  res.cookie(names.refresh, '', {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/api/v1/auth',
    maxAge: 0,
  });

  res.cookie(names.refresh, '', {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}
