import { LegacyBridgeService } from '../../core/legacy-bridge.service';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/**
 * `uiConfigService.appendConfigToScope(scope)`: when UIconfig.json enables the UI display configuration, `response` is
 * set to it (hidden / read-only fields of the loan forms). Reads the promise the legacy service cached at start-up.
 */
export function appendUiConfig(bridge: LegacyBridgeService, target: { response?: Any }): void {
  const cache = bridge.get<Any>('$templateCache');
  const jsonData = cache?.get('configJsonObj');
  if (jsonData != null && jsonData != '') {
    jsonData.then((data: Any) => {
      if (data != '' && data != null && data != 'undefined') {
        if (data.enableUIDisplayConfiguration != null && data.enableUIDisplayConfiguration == true) {
          target.response = data;
        }
      }
    });
  }
}
