import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_VERSION_PATH } from '../../core/api-config';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/**
 * Port of ng-file-upload's `Upload.upload({url, data})` as used by the legacy loan screens: a multipart/form-data POST
 * with one part per defined `data` field, in order (File parts keep their file name). The API host, tenant header and
 * Authorization are added by `apiInterceptor`, like for every other request.
 */
export function legacyUpload(http: HttpClient, path: string, data: Record<string, Any>): Observable<Any> {
  const body = new FormData();
  for (const [key, value] of Object.entries(data)) {
    if (value === undefined || value === null) {
      continue;
    }
    if (value instanceof Blob) {
      body.append(key, value, (value as File).name);
    } else {
      body.append(key, String(value));
    }
  }
  return http.post(`${API_VERSION_PATH}${path}`, body);
}
