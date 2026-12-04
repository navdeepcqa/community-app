import { ChosenSelect, selectToArray } from './chosen-select';

function makeSelect(html: string, attrs: Record<string, string> = {}): HTMLSelectElement {
  const host = document.createElement('div');
  host.innerHTML = `<label for="officeId">Office</label><select id="officeId" name="office" ng-model="formData.officeId">${html}</select>`;
  document.body.appendChild(host);
  const select = host.querySelector('select')!;
  for (const [k, v] of Object.entries(attrs)) select.setAttribute(k, v);
  return select;
}

const fire = (el: Element, type: string, init: KeyboardEventInit & MouseEventInit = {}) =>
  el.dispatchEvent(type.startsWith('key') ? new KeyboardEvent(type, { bubbles: true, ...init }) : new MouseEvent(type, { bubbles: true, cancelable: true, ...init }));

describe('ChosenSelect (jQuery-free Chosen 1.0.0 port)', () => {
  afterEach(() => (document.body.innerHTML = ''));

  it('renders the Chosen markup after the hidden native select, which keeps its attributes and options', () => {
    const select = makeSelect('<option value="">--Office--</option><option value="number:1">Head Office</option><option value="number:2">Branch</option>');
    const chosen = new ChosenSelect(select, { search_contains: true });
    expect(select.style.display).toBe('none');
    expect(select.getAttribute('ng-model')).toBe('formData.officeId');
    expect(select.nextElementSibling).toBe(chosen.container);
    expect(chosen.container.id).toBe('officeId_chosen');
    expect(chosen.container.className).toBe('chosen-container chosen-container-single');
    expect(chosen.container.querySelector('a.chosen-single > span')!.textContent).toBe('--Office--');
    expect(chosen.container.querySelector('.chosen-drop > .chosen-search > input')).not.toBeNull();
    // Like Chosen 1.0.0, the result list is filled when the drop opens.
    expect(chosen.container.querySelectorAll('ul.chosen-results > li').length).toBe(0);
    fire(chosen.container, 'mousedown');
    expect(Array.from(chosen.container.querySelectorAll('ul.chosen-results > li')).map((li) => li.className)).toEqual([
      'active-result result-selected highlighted', 'active-result', 'active-result',
    ]);
    chosen.destroy();
    expect(select.style.display).toBe('');
    expect(document.getElementById('officeId_chosen')).toBeNull();
  });

  it('opens on mousedown, filters with search_contains and highlights the match, selects on mouseup', () => {
    const select = makeSelect('<option value="number:1">Head Office</option><option value="number:2">Branch Office</option><option value="number:3">Other</option>');
    const changes: string[] = [];
    select.addEventListener('change', () => changes.push(select.value));
    const chosen = new ChosenSelect(select, { search_contains: true });
    fire(chosen.container.querySelector('.chosen-single')!, 'mousedown');
    expect(chosen.container.classList).toContain('chosen-with-drop');
    expect(chosen.container.classList).toContain('chosen-container-active');
    const input = chosen.container.querySelector<HTMLInputElement>('.chosen-search input')!;
    input.value = 'office';
    fire(input, 'keyup', { keyCode: 70 } as KeyboardEventInit);
    const items = chosen.container.querySelectorAll('.chosen-results li.active-result');
    expect(items.length).toBe(2);
    expect(items[1].innerHTML).toBe('Branch <em>Office</em>');
    fire(items[1], 'mouseup');
    expect(select.value).toBe('number:2');
    expect(changes).toEqual(['number:2']);
    expect(chosen.container.querySelector('.chosen-single span')!.textContent).toBe('Branch Office');
    expect(chosen.container.classList).not.toContain('chosen-with-drop');
  });

  it('shows "No results match" and supports keyboard selection; update() follows the native select', () => {
    const select = makeSelect('<option value="a">Alpha</option><option value="b">Beta</option>');
    const chosen = new ChosenSelect(select, { search_contains: true });
    fire(chosen.container, 'mousedown');
    const input = chosen.container.querySelector<HTMLInputElement>('input')!;
    input.value = 'zz';
    fire(input, 'keyup', { keyCode: 90 } as KeyboardEventInit);
    expect(chosen.container.querySelector('li.no-results')!.textContent).toBe('No results match "zz"');
    input.value = '';
    fire(input, 'keyup', { keyCode: 8 } as KeyboardEventInit);
    fire(input, 'keydown', { keyCode: 40 } as KeyboardEventInit);
    fire(input, 'keyup', { keyCode: 13 } as KeyboardEventInit);
    expect(select.value).toBe('b');
    select.value = 'a';
    chosen.update();
    expect(chosen.container.querySelector('.chosen-single span')!.textContent).toBe('Alpha');
  });

  it('multi-select renders choices and removes them', () => {
    const select = makeSelect('<option value="1" selected>One</option><option value="2">Two</option>');
    select.multiple = true;
    select.options[0].selected = true;
    const chosen = new ChosenSelect(select);
    expect(chosen.container.className).toBe('chosen-container chosen-container-multi');
    expect(chosen.container.querySelector('li.search-choice span')!.textContent).toBe('One');
    fire(chosen.container.querySelector('a.search-choice-close')!, 'click');
    expect(select.options[0].selected).toBe(false);
    expect(chosen.container.querySelector('li.search-choice')).toBeNull();
  });

  it('parses optgroups like Chosen SelectParser', () => {
    const select = makeSelect('<optgroup label="G"><option value="1">One</option></optgroup><option value="">  </option>');
    const parsed = selectToArray(select);
    expect(parsed[0]).toMatchObject({ group: true, label: 'G', children: 1 });
    expect(parsed[1]).toMatchObject({ value: '1', text: 'One', group_array_index: 0, options_index: 0 });
  });
});
