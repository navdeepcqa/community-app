import { followClosestHashLink } from './anchor-click';

function click(el: Element): MouseEvent {
  const e = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
  Object.defineProperty(e, 'target', { value: el });
  return e;
}

describe('anchor click parity', () => {
  it('follows the hash link around an inner button (legacy Cancel)', () => {
    const a = document.createElement('a'); a.setAttribute('href', '#/offices');
    const b = document.createElement('button'); b.type = 'reset'; a.appendChild(b);
    expect(followClosestHashLink(click(b))).toBe('#/offices');
  });
  it('leaves plain links and non-hash links to the browser', () => {
    const a = document.createElement('a'); a.setAttribute('href', '#/offices');
    expect(followClosestHashLink(click(a))).toBeNull();
    const ext = document.createElement('a'); ext.setAttribute('href', 'http://x/'); const b = document.createElement('button'); ext.appendChild(b);
    expect(followClosestHashLink(click(b))).toBeNull();
  });
});
