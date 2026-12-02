/**
 * The legacy `ResourceFactory` port used by the ported-controller slices (S4 products, then S5–S9). There is one
 * implementation, `core/resource-factory.service.ts` (S3), which builds exactly the baseline requests from the
 * definitions generated out of ResourceFactoryProvider.js; this module re-exports it under the name the legacy-port
 * screens use (`features/products/legacy-screen.ts` wraps it in the callback API of the legacy controllers).
 */
export { ResourceFactory as LegacyResourceFactory, buildUrl, encodeUriQuery, encodeUriSegment, serializeParams, toJsonValue } from '../core/resource-factory.service';
export type { ResourceAction, ResourceDefinition } from '../core/resource-factory.service';
export { LEGACY_RESOURCES } from '../core/legacy-resources';
