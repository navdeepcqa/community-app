import { createNativeLocation } from './native-legacy';

describe('native $location', () => {
  it('applies path().search() as one address change, like a digest', async () => {
    window.location.hash = '#/reports/all';
    const changes: string[] = [];
    const spy = () => changes.push(window.location.hash);
    window.addEventListener('popstate', spy);
    const loc = createNativeLocation();
    loc.path('/run_report/Client Listing').search({ reportId: 1, type: 'Table' });
    expect(loc.path()).toBe('/run_report/Client Listing');
    expect(loc.search()).toEqual({ reportId: '1', type: 'Table' });
    expect(window.location.hash).toBe('#/reports/all');
    await Promise.resolve();
    window.removeEventListener('popstate', spy);
    expect(decodeURIComponent(window.location.hash)).toBe('#/run_report/Client Listing?reportId=1&type=Table');
    expect(changes.length).toBeLessThanOrEqual(1);
  });
});
