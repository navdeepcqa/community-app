import { HttpErrorResponse, HttpEvent, HttpHandlerFn, HttpInterceptorFn, HttpRequest, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable, tap, finalize } from 'rxjs';
import { currentApiConfig } from './api-config';
import { ApiErrorStore, errorFields, mapApiError, EMPTY_ERRORS } from './api-errors';
import { BlockUiService } from './block-ui.service';
import { NavigationService } from './navigation.service';
import { SessionService } from './session.service';

/** Requests to the Fineract API are written as paths starting with this prefix. */
export const API_PATH_PREFIX = '/fineract-provider/';

/**
 * The Angular counterpart of the legacy request pipeline, for every `/fineract-provider/...` call:
 * - BR-1: prefix the API host and send `Fineract-Platform-TenantId` (initialTasks.js, HttpService `demoUrl` interceptor);
 * - BR-2: send the same `Authorization` (and two-factor) header as the legacy `$http` defaults;
 * - send `Content-Type: application/json; charset=utf-8` like the legacy defaults (not for FormData uploads);
 * - BR-8: on failure publish the same error state as notificationWidget.js (`errorStatus`/`errorDetails` in
 *   ApiErrorStore, and the `validationerror` class on `#<parameterName>` inputs); clear it on success;
 * - BR-7: when a write returns `commandId` (maker-checker), go to `/viewMakerCheckerTask/<commandId>`;
 * - drive the loading overlay (BlockUiService) while the request runs.
 * Other requests (translations, static files) pass through untouched.
 */
export const apiInterceptor: HttpInterceptorFn = (req: HttpRequest<unknown>, next: HttpHandlerFn): Observable<HttpEvent<unknown>> => {
  if (!req.url.startsWith(API_PATH_PREFIX)) {
    return next(req);
  }
  const session = inject(SessionService);
  const blockUi = inject(BlockUiService);
  const nav = inject(NavigationService);
  const errors = inject(ApiErrorStore);
  const config = currentApiConfig();

  let headers = req.headers.set('Fineract-Platform-TenantId', config.tenantId);
  // FormData (document/photo/signature uploads) keeps the browser's multipart Content-Type with its boundary, like the
  // legacy uploads (Upload.upload / `$http` with `Content-Type: undefined`).
  if (!(req.body instanceof FormData)) {
    headers = headers.set('Content-Type', 'application/json; charset=utf-8');
  }
  const auth = session.authorizationHeader();
  if (auth) {
    headers = headers.set('Authorization', auth);
  }
  const tfa = session.twoFactorHeader();
  if (tfa) {
    headers = headers.set('Fineract-Platform-TFA-Token', tfa);
  }
  const apiReq = req.clone({ url: config.host + req.url, headers });

  blockUi.start();

  return next(apiReq).pipe(
    tap({
      next: (event) => {
        if (!(event instanceof HttpResponse)) {
          return;
        }
        errors.set(EMPTY_ERRORS);
        clearFieldErrors();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const body = event.body as any;
        if (req.method !== 'GET' && body && body.commandId && req.url.indexOf('makercheckers/') < 0) {
          nav.go('/viewMakerCheckerTask/' + body.commandId);
        }
      },
      error: (error: unknown) => {
        if (!(error instanceof HttpErrorResponse)) {
          return;
        }
        clearFieldErrors();
        const state = mapApiError(error, req.url);
        errors.set(state);
        for (const field of errorFields(state)) {
          document.getElementById(field)?.classList.add('validationerror');
        }
      },
    }),
    finalize(() => blockUi.stop()),
  );
};

/** Same as `removeErrors()` in notificationWidget.js. */
function clearFieldErrors(): void {
  document.querySelectorAll('.validationerror').forEach((el) => el.classList.remove('validationerror'));
}
