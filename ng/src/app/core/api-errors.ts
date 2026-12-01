import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';

/** One field or global error, same shape the legacy interceptor puts in `$rootScope.errorDetails`. */
export interface ApiError {
  field?: string;
  code: string;
  body?: unknown;
  args?: { params: { value: unknown }[] };
}

export interface ApiErrorState {
  /** Set for 0/401/405/500 responses, like `$rootScope.errorStatus`. */
  status: string | null;
  /** One array per failed response, like `$rootScope.errorDetails`. */
  details: ApiError[][];
}

export const EMPTY_ERRORS: ApiErrorState = { status: null, details: [] };

/**
 * BR-8: maps a failed API response exactly like `responseError` in app/scripts/modules/notificationWidget.js.
 * Batch responses (`/batches`) carry an array of `{body}` items; other responses carry the error JSON itself.
 */
export function mapApiError(error: HttpErrorResponse, url: string): ApiErrorState {
  const state: ApiErrorState = { status: null, details: [] };
  switch (error.status) {
    case 0:
      state.status = 'No connection. Verify application is running.';
      return state;
    case 401:
      state.status = 'Unauthorized';
      return state;
    case 405:
      state.status = 'HTTP verb not supported [405]';
      return state;
    case 500:
      state.status = 'Internal Server Error [500].';
      return state;
  }

  const responses: { body: string }[] =
    url.indexOf('batches') > 0 && Array.isArray(error.error)
      ? (error.error as { body: string }[])
      : [{ body: typeof error.error === 'string' ? error.error : JSON.stringify(error.error) }];

  for (const response of responses) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let json: any;
    try {
      json = JSON.parse(response.body);
    } catch {
      json = {};
    }
    const errors: ApiError[] = [];
    if (json && Array.isArray(json.errors)) {
      for (const e of json.errors) {
        errors.push({
          field: e.parameterName,
          code: e.userMessageGlobalisationCode,
          body: json,
          args: { params: (e.args || []).map((a: { value: unknown }) => ({ value: a.value })) },
        });
      }
    } else if (json && json.userMessageGlobalisationCode) {
      errors.push({ code: json.userMessageGlobalisationCode });
    }
    state.details.push(errors);
  }
  return state;
}

/** The field names an error state marks invalid (the legacy code adds `validationerror` to `#<field>`). */
export function errorFields(state: ApiErrorState): string[] {
  return state.details.flat().map((e) => e.field).filter((f): f is string => !!f);
}

/** Current API error state for the page, shown by `<mifos-api-validate>`. */
@Injectable({ providedIn: 'root' })
export class ApiErrorStore {
  readonly state = signal<ApiErrorState>(EMPTY_ERRORS);

  clear(): void {
    this.state.set(EMPTY_ERRORS);
  }

  set(state: ApiErrorState): void {
    this.state.set(state);
  }
}
