import { HybridWindow, legacyAngularJs, loadLegacyApp } from './legacy-loader';

const ANGULARJS = { version: { full: '1.8.3' } };

describe('loadLegacyApp', () => {
  it('resolves when AngularJS and the mifosX modules are loaded', async () => {
    const win = { angular: ANGULARJS, mifosX: { ng: {} } } as unknown as HybridWindow;
    await expect(loadLegacyApp(win)).resolves.toBeUndefined();
  });

  it('rejects when scripts.js did not load AngularJS', async () => {
    await expect(loadLegacyApp({} as HybridWindow)).rejects.toThrow(/window.angular\) is missing/);
  });

  it('rejects when the mifosX modules are missing', async () => {
    const win = { angular: ANGULARJS } as unknown as HybridWindow;
    await expect(loadLegacyApp(win)).rejects.toThrow(/window.mifosX\) are missing/);
  });
});

describe('legacyAngularJs', () => {
  it('returns window.angular when AngularJS is loaded', () => {
    expect(legacyAngularJs({ angular: ANGULARJS } as unknown as HybridWindow)).toBe(ANGULARJS);
  });

  it('throws when AngularJS is missing', () => {
    expect(() => legacyAngularJs({} as HybridWindow)).toThrow(/AngularJS global/);
  });
});
