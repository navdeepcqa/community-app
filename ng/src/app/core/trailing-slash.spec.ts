import { needsTrailingSlash } from './trailing-slash';

describe('trailing-slash parity', () => {
  it('adds the slash for routes declared with one in routes.js', () => {
    expect(needsTrailingSlash('/users')).toBe(true);
    expect(needsTrailingSlash('/createuser')).toBe(true);
    expect(needsTrailingSlash('/loans/83/reschedule')).toBe(true);
  });
  it('leaves other routes alone', () => {
    expect(needsTrailingSlash('/users/')).toBe(false);
    expect(needsTrailingSlash('/usersetting')).toBe(false);
    expect(needsTrailingSlash('/offices')).toBe(false);
    expect(needsTrailingSlash('/')).toBe(false);
  });
});
