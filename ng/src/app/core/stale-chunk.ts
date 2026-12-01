/**
 * Recovery from lazy chunks that no longer exist on the server.
 *
 * Migrated screens are lazy-loaded from content-hashed chunks. After a new release is deployed, a page that was opened
 * on the previous build still asks for the previous build's chunk names; nginx answers 404 and the import rejects
 * ("Failed to fetch dynamically imported module"). Without handling, the app silently freezes (e.g. Sign In stays on
 * "loading…": ContextQA crawl run 953). The legacy AngularJS app never had lazy chunks, so this is new behaviour the
 * migration must own.
 *
 * Recovery: reload the page once per served build so the browser picks up the new index and chunks. A second failure
 * on the same build is a real error and is rethrown (no reload loop).
 */
export const STALE_CHUNK_RELOAD_KEY = 'mifosX.staleChunkReload';

const CHUNK_ERROR = /dynamically imported module|Importing a module script failed|error loading dynamically imported module|Loading chunk [\w-]+ failed|ChunkLoadError/i;

export function isChunkLoadError(error: unknown): boolean {
  const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error ?? '');
  return CHUNK_ERROR.test(message);
}

/** The build the page was served from (`<meta name="build">`), or '' when absent (dev/tests). */
export function servedBuild(doc: Document = document): string {
  return doc.querySelector<HTMLMetaElement>('meta[name="build"]')?.content ?? '';
}

/**
 * Handles a failed lazy import. Returns true when a reload was triggered (the caller should stop), and rethrows the
 * error otherwise.
 */
export function recoverFromStaleChunk(
  error: unknown,
  win: Pick<Window, 'location' | 'sessionStorage'> = window,
  doc: Document = document,
): true {
  if (isChunkLoadError(error)) {
    const build = servedBuild(doc) || 'unknown';
    let already: string | null = null;
    try {
      already = win.sessionStorage.getItem(STALE_CHUNK_RELOAD_KEY);
    } catch {
      already = null;
    }
    if (already !== build) {
      try {
        win.sessionStorage.setItem(STALE_CHUNK_RELOAD_KEY, build);
      } catch {
        // storage unavailable: reload anyway; the browser cache revalidation still picks up the new index
      }
      win.location.reload();
      return true;
    }
  }
  throw error;
}
