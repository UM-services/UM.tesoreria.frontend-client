import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';
import { API_URL } from './tokens';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const apiUrl = inject(API_URL);
  const currentUser = authService.currentUserSignal();

  const apiOrigin = apiUrl.startsWith('http')
    ? new URL(apiUrl).origin
    : (typeof window !== 'undefined' ? window.location.origin : '');
  const esApi = req.url.startsWith(apiOrigin) || req.url.startsWith('/api/') || req.url.startsWith('api/');

  if (currentUser && currentUser.token && esApi) {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${currentUser.token}`
    };
    const authReq = req.clone({ setHeaders: headers });
    return next(authReq);
  }

  return next(req);
};
