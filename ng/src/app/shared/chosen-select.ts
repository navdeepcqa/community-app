/*
 * Chosen 1.0.0 (c) 2011-2013 by Harvest, MIT License, https://github.com/harvesthq/chosen/blob/master/LICENSE.md
 *
 * S11 B2: a dependency-free TypeScript port of the parts of Chosen 1.0.0 (jQuery version) the app uses, replacing the
 * vendored jQuery plugin. It renders the same markup with the same classes and ids (`#<id>_chosen.chosen-container`,
 * `a.chosen-single > span`, `.chosen-drop > .chosen-search > input`, `ul.chosen-results > li.active-result`, multi:
 * `ul.chosen-choices > li.search-choice`), reacts to the same events (mousedown on the container opens, mouseup on a
 * result selects, keyboard up/down/enter/esc/tab, typing filters) and keeps the hidden native <select> (options,
 * values, name, ng-model attributes) as the source of truth, so existing UI tests keep working on both.
 * Options supported: `search_contains`, `width`, placeholders via `data-placeholder`.
 */

interface ResultItem {
  array_index: number;
  options_index?: number;
  value?: string;
  text?: string;
  html?: string;
  label?: string;
  selected?: boolean;
  disabled?: boolean;
  group?: boolean;
  group_array_index?: number;
  classes?: string;
  style?: string;
  empty?: boolean;
  children?: number;
  search_match?: boolean;
  group_match?: boolean;
  active_options?: number;
  search_text?: string;
}

export interface ChosenOptions {
  search_contains?: boolean;
  width?: string;
  placeholder_text_single?: string;
  placeholder_text_multiple?: string;
  no_results_text?: string;
}

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** SelectParser.select_to_array */
export function selectToArray(select: HTMLSelectElement): ResultItem[] {
  const parsed: ResultItem[] = [];
  let optionsIndex = 0;
  const addOption = (node: Node, groupIndex?: number, groupDisabled?: boolean) => {
    if (node.nodeName.toUpperCase() !== 'OPTION') return;
    const o = node as HTMLOptionElement;
    if (o.text !== '') {
      if (groupIndex !== undefined) parsed[groupIndex].children = (parsed[groupIndex].children ?? 0) + 1;
      parsed.push({
        array_index: parsed.length, options_index: optionsIndex, value: o.value, text: o.text, html: o.innerHTML,
        selected: o.selected, disabled: groupDisabled === true ? true : o.disabled, group_array_index: groupIndex,
        classes: o.className, style: o.style.cssText,
      });
    } else {
      parsed.push({ array_index: parsed.length, options_index: optionsIndex, empty: true });
    }
    optionsIndex += 1;
  };
  select.childNodes.forEach((node) => {
    if (node.nodeName.toUpperCase() === 'OPTGROUP') {
      const g = node as HTMLOptGroupElement;
      const index = parsed.length;
      parsed.push({ array_index: index, group: true, label: escapeHtml(g.label), children: 0, disabled: g.disabled });
      g.childNodes.forEach((c) => addOption(c, index, g.disabled));
    } else {
      addOption(node);
    }
  });
  return parsed;
}

export class ChosenSelect {
  static readonly defaultSingleText = 'Select an Option';
  static readonly defaultMultipleText = 'Select Some Options';
  static readonly defaultNoResultText = 'No results match';

  readonly container: HTMLDivElement;
  private readonly isMultiple: boolean;
  private readonly searchContains: boolean;
  private defaultText = '';
  private resultsNoneFound = '';
  private activeField = false;
  private mouseOnContainer = false;
  private resultsShowing = false;
  private resultHighlight: HTMLElement | null = null;
  private resultSingleSelected: HTMLElement | null = null;
  private resultsData: ResultItem[] = [];
  private currentSelectedIndex: number;
  private selectedOptionCount: number | null = null;
  private backstrokeLength = 0;
  private pendingBackstroke: HTMLElement | null = null;
  private isDisabled = false;
  private readonly searchField: HTMLInputElement;
  private readonly searchResults: HTMLUListElement;
  private readonly selectedItem: HTMLAnchorElement | null = null;
  private readonly searchChoices: HTMLUListElement | null = null;
  private readonly searchContainer: HTMLElement;
  private readonly labels: HTMLLabelElement[] = [];
  private readonly listeners: Array<[EventTarget, string, EventListener, boolean?]> = [];
  private readonly docClick = (e: Event) => this.testActiveClick(e);

  /** `onChange` replaces jQuery's `trigger('change')` on the select. */
  constructor(
    readonly formField: HTMLSelectElement,
    private readonly options: ChosenOptions = {},
    private readonly onChange: () => void = () => formField.dispatchEvent(new Event('change', { bubbles: true })),
  ) {
    this.isMultiple = formField.multiple;
    this.searchContains = !!options.search_contains;
    this.currentSelectedIndex = formField.selectedIndex;
    this.setDefaultText();
    const classes = ['chosen-container', `chosen-container-${this.isMultiple ? 'multi' : 'single'}`];
    if (formField.classList.contains('chosen-rtl')) classes.push('chosen-rtl');
    const container = document.createElement('div');
    container.className = classes.join(' ');
    container.setAttribute('style', `width: ${options.width ?? `${formField.offsetWidth}px`};`);
    container.title = formField.title;
    if (formField.id.length) container.id = `${formField.id.replace(/[^\w]/g, '_')}_chosen`;
    container.innerHTML = this.isMultiple
      ? `<ul class="chosen-choices"><li class="search-field"><input type="text" value="${escapeHtml(this.defaultText)}" class="default" autocomplete="off" style="width:25px;" /></li></ul><div class="chosen-drop"><ul class="chosen-results"></ul></div>`
      : `<a class="chosen-single chosen-default" tabindex="-1"><span>${escapeHtml(this.defaultText)}</span><div><b></b></div></a><div class="chosen-drop"><div class="chosen-search"><input type="text" autocomplete="off" /></div><ul class="chosen-results"></ul></div>`;
    formField.style.display = 'none';
    formField.after(container);
    this.container = container;
    this.searchField = container.querySelector('input')!;
    this.searchResults = container.querySelector('ul.chosen-results')!;
    if (this.isMultiple) {
      this.searchChoices = container.querySelector('ul.chosen-choices');
      this.searchContainer = container.querySelector('li.search-field')!;
    } else {
      this.searchContainer = container.querySelector('div.chosen-search')!;
      this.selectedItem = container.querySelector('.chosen-single');
    }
    this.resultsBuild();
    this.setTabIndex();
    this.setLabelBehavior();
    this.registerObservers();
  }

  // ------------------------------------------------------------------ public API

  /** `chosen:updated` */
  update(): void {
    this.setDefaultText();
    if (!this.isMultiple) this.currentSelectedIndex = this.formField.selectedIndex;
    this.resultClearHighlight();
    this.resultSingleSelected = null;
    this.resultsBuild();
    if (this.resultsShowing) this.winnowResults();
  }

  destroy(): void {
    document.removeEventListener('click', this.docClick);
    for (const [target, type, fn, capture] of this.listeners) target.removeEventListener(type, fn, capture);
    if (this.searchField.tabIndex) this.formField.tabIndex = this.searchField.tabIndex;
    this.container.remove();
    this.formField.style.display = '';
  }

  // ------------------------------------------------------------------ setup

  private on(target: EventTarget, type: string, fn: (e: Event) => void, capture = false): void {
    const listener = fn as EventListener;
    target.addEventListener(type, listener, capture);
    this.listeners.push([target, type, listener, capture]);
  }

  private setDefaultText(): void {
    const ph = this.formField.getAttribute('data-placeholder');
    this.defaultText = ph
      ? ph
      : this.isMultiple
        ? this.options.placeholder_text_multiple || ChosenSelect.defaultMultipleText
        : this.options.placeholder_text_single || ChosenSelect.defaultSingleText;
    this.resultsNoneFound = this.formField.getAttribute('data-no_results_text') || this.options.no_results_text || ChosenSelect.defaultNoResultText;
  }

  private registerObservers(): void {
    this.on(this.container, 'mousedown', (e) => this.containerMousedown(e as MouseEvent));
    this.on(this.container, 'mouseenter', () => (this.mouseOnContainer = true));
    this.on(this.container, 'mouseleave', () => (this.mouseOnContainer = false));
    this.on(this.searchResults, 'mouseup', (e) => this.searchResultsMouseup(e as MouseEvent));
    this.on(this.searchResults, 'mouseover', (e) => this.searchResultsMouseover(e));
    this.on(this.searchResults, 'mouseout', (e) => this.searchResultsMouseout(e));
    this.on(this.searchResults, 'wheel', (e) => this.searchResultsWheel(e as WheelEvent));
    this.on(this.searchField, 'blur', () => this.inputBlur());
    this.on(this.searchField, 'keyup', (e) => this.keyupChecker(e as KeyboardEvent));
    this.on(this.searchField, 'keydown', (e) => this.keydownChecker(e as KeyboardEvent));
    this.on(this.searchField, 'focus', () => this.inputFocus());
    if (this.isMultiple) {
      this.on(this.searchChoices!, 'click', (e) => this.choicesClick(e));
    } else {
      this.on(this.container, 'click', (e) => e.preventDefault());
    }
  }

  private setTabIndex(): void {
    if (this.formField.tabIndex) {
      const t = this.formField.tabIndex;
      this.formField.tabIndex = -1;
      this.searchField.tabIndex = t;
    }
  }

  private setLabelBehavior(): void {
    const parentLabel = this.formField.closest('label');
    if (parentLabel) this.labels.push(parentLabel);
    else if (this.formField.id.length) {
      document.querySelectorAll<HTMLLabelElement>(`label[for='${CSS.escape(this.formField.id)}']`).forEach((l) => this.labels.push(l));
    }
    for (const l of this.labels) this.on(l, 'click', (e) => (this.isMultiple ? this.containerMousedown(e as MouseEvent) : this.activateField()));
  }

  // ------------------------------------------------------------------ container / field state

  private containerMousedown(e?: MouseEvent): void {
    if (this.isDisabled) return;
    if (e && e.type === 'mousedown' && !this.resultsShowing) e.preventDefault();
    if (e && (e.target as Element)?.classList?.contains('search-choice-close')) return;
    if (!this.activeField) {
      if (this.isMultiple) this.searchField.value = '';
      document.addEventListener('click', this.docClick);
      this.resultsShow();
    } else if (!this.isMultiple && e && (e.target === this.selectedItem || (e.target as Element)?.closest?.('a.chosen-single'))) {
      e.preventDefault();
      this.resultsToggle();
    }
    this.activateField();
  }

  private testActiveClick(e: Event): void {
    const target = e.target as Element | null;
    if (target && target.closest?.('.chosen-container') === this.container) this.activeField = true;
    else this.closeField();
  }

  private closeField(): void {
    document.removeEventListener('click', this.docClick);
    this.activeField = false;
    this.resultsHide();
    this.container.classList.remove('chosen-container-active');
    this.clearBackstroke();
    this.showSearchFieldDefault();
    this.searchFieldScale();
  }

  private activateField(): void {
    this.container.classList.add('chosen-container-active');
    this.activeField = true;
    this.searchField.focus();
  }

  private inputFocus(): void {
    if (this.isMultiple) {
      if (!this.activeField) setTimeout(() => this.containerMousedown(), 50);
    } else if (!this.activeField) {
      this.activateField();
    }
  }

  private inputBlur(): void {
    if (!this.mouseOnContainer) {
      this.activeField = false;
      setTimeout(() => this.blurTest(), 100);
    }
  }

  private blurTest(): void {
    if (!this.activeField && this.container.classList.contains('chosen-container-active')) this.closeField();
  }

  private searchFieldDisabled(): void {
    this.isDisabled = this.formField.disabled;
    if (this.isDisabled) {
      this.container.classList.add('chosen-disabled');
      this.searchField.disabled = true;
      this.closeField();
    } else {
      this.container.classList.remove('chosen-disabled');
      this.searchField.disabled = false;
    }
  }

  // ------------------------------------------------------------------ results

  private choicesCount(): number {
    if (this.selectedOptionCount != null) return this.selectedOptionCount;
    this.selectedOptionCount = Array.from(this.formField.options).filter((o) => o.selected).length;
    return this.selectedOptionCount;
  }

  private resultsBuild(): void {
    this.selectedOptionCount = null;
    this.resultsData = selectToArray(this.formField);
    if (this.isMultiple) {
      this.searchChoices!.querySelectorAll('li.search-choice').forEach((li) => li.remove());
    } else {
      this.singleSetSelectedText();
      this.searchField.readOnly = false;
      this.container.classList.remove('chosen-container-single-nosearch');
    }
    this.searchResults.innerHTML = this.resultsOptionBuild(true);
    this.searchFieldDisabled();
    this.showSearchFieldDefault();
    this.searchFieldScale();
  }

  private resultsOptionBuild(first = false): string {
    let html = '';
    for (const item of this.resultsData) {
      html += item.group ? this.resultAddGroup(item) : this.resultAddOption(item);
      if (first) {
        if (item.selected && this.isMultiple) this.choiceBuild(item);
        else if (item.selected && !this.isMultiple) this.singleSetSelectedText(item.text);
      }
    }
    return html;
  }

  private includeOptionInResults(item: ResultItem): boolean {
    return !item.empty;
  }

  private resultAddOption(item: ResultItem): string {
    if (!item.search_match || !this.includeOptionInResults(item)) return '';
    const classes: string[] = [];
    if (!item.disabled && !(item.selected && this.isMultiple)) classes.push('active-result');
    if (item.disabled && !(item.selected && this.isMultiple)) classes.push('disabled-result');
    if (item.selected) classes.push('result-selected');
    if (item.group_array_index != null) classes.push('group-option');
    if (item.classes) classes.push(item.classes);
    const style = item.style ? ` style="${item.style}"` : '';
    return `<li class="${classes.join(' ')}"${style} data-option-array-index="${item.array_index}">${item.search_text}</li>`;
  }

  private resultAddGroup(item: ResultItem): string {
    if (!(item.search_match || item.group_match) || !(item.active_options! > 0)) return '';
    return `<li class="group-result">${item.search_text}</li>`;
  }

  private getSearchText(): string {
    return this.searchField.value === this.defaultText ? '' : escapeHtml(this.searchField.value.trim());
  }

  private winnowResults(): void {
    this.noResultsClear();
    let results = 0;
    const searchText = this.getSearchText();
    const escaped = searchText.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
    const regex = new RegExp((this.searchContains ? '' : '^') + escaped, 'i');
    const zregex = new RegExp(escaped, 'i');
    for (const option of this.resultsData) {
      option.search_match = false;
      let group: ResultItem | null = null;
      if (!this.includeOptionInResults(option)) continue;
      if (option.group) {
        option.group_match = false;
        option.active_options = 0;
      }
      if (option.group_array_index != null && this.resultsData[option.group_array_index]) {
        group = this.resultsData[option.group_array_index];
        if (group.active_options === 0 && group.search_match) results += 1;
        group.active_options = (group.active_options ?? 0) + 1;
      }
      if (!option.group) {
        option.search_text = option.html!;
        option.search_match = this.searchStringMatch(option.search_text, regex);
        if (option.search_match) results += 1;
      } else {
        option.search_text = option.label;
        option.search_match = this.searchStringMatch(option.search_text!, regex);
      }
      if (option.search_match) {
        if (searchText.length) {
          const startpos = option.search_text!.search(zregex);
          const text = option.search_text!.substr(0, startpos + searchText.length) + '</em>' + option.search_text!.substr(startpos + searchText.length);
          option.search_text = text.substr(0, startpos) + '<em>' + text.substr(startpos);
        }
        if (group) group.group_match = true;
      } else if (option.group_array_index != null && this.resultsData[option.group_array_index].search_match) {
        option.search_match = true;
      }
    }
    this.resultClearHighlight();
    if (results < 1 && searchText.length) {
      this.searchResults.innerHTML = '';
      this.noResults(searchText);
    } else {
      this.searchResults.innerHTML = this.resultsOptionBuild();
      this.winnowResultsSetHighlight();
    }
  }

  private searchStringMatch(text: string, regex: RegExp): boolean {
    if (regex.test(text)) return true;
    if (text.indexOf(' ') >= 0 || text.indexOf('[') === 0) {
      for (const part of text.replace(/\[|\]/g, '').split(' ')) if (regex.test(part)) return true;
    }
    return false;
  }

  private winnowResultsSetHighlight(): void {
    const selected = this.isMultiple ? null : this.searchResults.querySelector<HTMLElement>('.result-selected.active-result');
    const target = selected ?? this.searchResults.querySelector<HTMLElement>('.active-result');
    if (target) this.resultDoHighlight(target);
  }

  private noResults(terms: string): void {
    const li = document.createElement('li');
    li.className = 'no-results';
    li.innerHTML = `${escapeHtml(this.resultsNoneFound)} "<span></span>"`;
    li.querySelector('span')!.innerHTML = terms;
    this.searchResults.appendChild(li);
  }

  private noResultsClear(): void {
    this.searchResults.querySelectorAll('.no-results').forEach((li) => li.remove());
  }

  private resultDoHighlight(el: HTMLElement): void {
    this.resultClearHighlight();
    this.resultHighlight = el;
    el.classList.add('highlighted');
    const maxHeight = parseInt(getComputedStyle(this.searchResults).maxHeight, 10);
    const visibleTop = this.searchResults.scrollTop;
    const visibleBottom = maxHeight + visibleTop;
    const highTop = el.offsetTop;
    const highBottom = highTop + el.offsetHeight;
    if (!Number.isNaN(maxHeight) && highBottom >= visibleBottom) this.searchResults.scrollTop = highBottom - maxHeight > 0 ? highBottom - maxHeight : 0;
    else if (highTop < visibleTop) this.searchResults.scrollTop = highTop;
  }

  private resultClearHighlight(): void {
    this.resultHighlight?.classList.remove('highlighted');
    this.resultHighlight = null;
  }

  private resultsShow(): void {
    this.container.classList.add('chosen-with-drop');
    this.resultsShowing = true;
    this.searchField.focus();
    this.winnowResults();
  }

  private resultsHide(): void {
    if (this.resultsShowing) {
      this.resultClearHighlight();
      this.container.classList.remove('chosen-with-drop');
    }
    this.resultsShowing = false;
  }

  private resultsToggle(): void {
    if (this.resultsShowing) this.resultsHide();
    else this.resultsShow();
  }

  private resultsSearch(): void {
    if (this.resultsShowing) this.winnowResults();
    else this.resultsShow();
  }

  private activeResultOf(target: EventTarget | null): HTMLElement | null {
    const el = target as Element | null;
    return (el?.closest?.('.active-result') as HTMLElement | null) ?? null;
  }

  private searchResultsMouseup(e: MouseEvent): void {
    const target = this.activeResultOf(e.target);
    if (target && this.searchResults.contains(target)) {
      this.resultHighlight = target;
      this.resultSelect(e);
      this.searchField.focus();
    }
  }

  private searchResultsMouseover(e: Event): void {
    const target = this.activeResultOf(e.target);
    if (target && this.searchResults.contains(target)) this.resultDoHighlight(target);
  }

  private searchResultsMouseout(e: Event): void {
    if ((e.target as Element)?.classList?.contains('active-result')) this.resultClearHighlight();
  }

  private searchResultsWheel(e: WheelEvent): void {
    e.preventDefault();
    this.searchResults.scrollTop += e.deltaY;
  }

  private resultSelect(e: { metaKey?: boolean; ctrlKey?: boolean; preventDefault?: () => void }): void {
    if (!this.resultHighlight) return;
    const high = this.resultHighlight;
    this.resultClearHighlight();
    if (this.isMultiple) {
      high.classList.remove('active-result');
    } else {
      if (this.resultSingleSelected) {
        this.resultSingleSelected.classList.remove('result-selected');
        const idx = Number(this.resultSingleSelected.getAttribute('data-option-array-index'));
        this.resultsData[idx].selected = false;
      }
      this.resultSingleSelected = high;
    }
    high.classList.add('result-selected');
    const item = this.resultsData[Number(high.getAttribute('data-option-array-index'))];
    item.selected = true;
    this.formField.options[item.options_index!].selected = true;
    this.selectedOptionCount = null;
    if (this.isMultiple) this.choiceBuild(item);
    else this.singleSetSelectedText(item.text);
    if (!((e.metaKey || e.ctrlKey) && this.isMultiple)) this.resultsHide();
    this.searchField.value = '';
    if (this.isMultiple || this.formField.selectedIndex !== this.currentSelectedIndex) this.onChange();
    this.currentSelectedIndex = this.formField.selectedIndex;
    this.searchFieldScale();
  }

  private singleSetSelectedText(text: string = this.defaultText): void {
    if (!this.selectedItem) return;
    if (text === this.defaultText) this.selectedItem.classList.add('chosen-default');
    else this.selectedItem.classList.remove('chosen-default');
    this.selectedItem.querySelector('span')!.textContent = text;
  }

  private resultDeselect(index: number): boolean {
    const item = this.resultsData[index];
    if (this.formField.options[item.options_index!].disabled) return false;
    item.selected = false;
    this.formField.options[item.options_index!].selected = false;
    this.selectedOptionCount = null;
    this.resultClearHighlight();
    if (this.resultsShowing) this.winnowResults();
    this.onChange();
    this.searchFieldScale();
    return true;
  }

  private showSearchFieldDefault(): void {
    if (this.isMultiple && this.choicesCount() < 1 && !this.activeField) {
      this.searchField.value = this.defaultText;
      this.searchField.classList.add('default');
    } else {
      this.searchField.value = '';
      this.searchField.classList.remove('default');
    }
  }

  private choicesClick(e: Event): void {
    e.preventDefault();
    if (!this.resultsShowing && !this.isDisabled) this.resultsShow();
  }

  private choiceBuild(item: ResultItem): void {
    const li = document.createElement('li');
    li.className = 'search-choice';
    li.innerHTML = `<span>${item.html}</span>`;
    if (item.disabled) {
      li.classList.add('search-choice-disabled');
    } else {
      const close = document.createElement('a');
      close.className = 'search-choice-close';
      close.setAttribute('data-option-array-index', String(item.array_index));
      close.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!this.isDisabled) this.choiceDestroy(close);
      });
      li.appendChild(close);
    }
    this.searchContainer.before(li);
  }

  private choiceDestroy(link: HTMLElement): void {
    if (this.resultDeselect(Number(link.getAttribute('data-option-array-index')))) {
      this.showSearchFieldDefault();
      if (this.isMultiple && this.choicesCount() > 0 && this.searchField.value.length < 1) this.resultsHide();
      link.closest('li')?.remove();
      this.searchFieldScale();
    }
  }

  private clearBackstroke(): void {
    this.pendingBackstroke?.classList.remove('search-choice-focus');
    this.pendingBackstroke = null;
  }

  private keydownBackstroke(): void {
    if (this.pendingBackstroke) {
      const link = this.pendingBackstroke.querySelector<HTMLElement>('a');
      if (link) this.choiceDestroy(link);
      this.clearBackstroke();
      return;
    }
    const choices = this.searchChoices?.querySelectorAll<HTMLElement>('li.search-choice');
    const last = choices && choices.length ? choices[choices.length - 1] : null;
    if (last && !last.classList.contains('search-choice-disabled')) {
      this.pendingBackstroke = last;
      this.keydownBackstroke();
    }
  }

  private keydownArrow(): void {
    if (this.resultsShowing && this.resultHighlight) {
      let next = this.resultHighlight.nextElementSibling;
      while (next && !next.matches('li.active-result')) next = next.nextElementSibling;
      if (next) this.resultDoHighlight(next as HTMLElement);
    } else {
      this.resultsShow();
    }
  }

  private keyupArrow(): void {
    if (!this.resultsShowing && !this.isMultiple) {
      this.resultsShow();
      return;
    }
    if (!this.resultHighlight) return;
    let prev = this.resultHighlight.previousElementSibling;
    while (prev && !prev.matches('li.active-result')) prev = prev.previousElementSibling;
    if (prev) this.resultDoHighlight(prev as HTMLElement);
    else {
      if (this.choicesCount() > 0) this.resultsHide();
      this.resultClearHighlight();
    }
  }

  private keyupChecker(e: KeyboardEvent): void {
    this.searchFieldScale();
    switch (e.keyCode || e.which) {
      case 8:
        if (this.isMultiple && this.backstrokeLength < 1 && this.choicesCount() > 0) {
          this.keydownBackstroke();
        } else if (!this.pendingBackstroke) {
          this.resultClearHighlight();
          this.resultsSearch();
        }
        break;
      case 13:
        e.preventDefault();
        if (this.resultsShowing) this.resultSelect(e);
        break;
      case 27:
        if (this.resultsShowing) this.resultsHide();
        break;
      case 9: case 38: case 40: case 16: case 91: case 17:
        break;
      default:
        this.resultsSearch();
    }
  }

  private keydownChecker(e: KeyboardEvent): void {
    const key = e.keyCode || e.which;
    this.searchFieldScale();
    if (key !== 8 && this.pendingBackstroke) this.clearBackstroke();
    switch (key) {
      case 8:
        this.backstrokeLength = this.searchField.value.length;
        break;
      case 9:
        if (this.resultsShowing && !this.isMultiple) this.resultSelect(e);
        this.mouseOnContainer = false;
        break;
      case 13:
        e.preventDefault();
        break;
      case 38:
        e.preventDefault();
        this.keyupArrow();
        break;
      case 40:
        e.preventDefault();
        this.keydownArrow();
        break;
    }
  }

  private searchFieldScale(): void {
    if (!this.isMultiple) return;
    const probe = document.createElement('div');
    const cs = getComputedStyle(this.searchField);
    probe.setAttribute('style', `position:absolute; left: -1000px; top: -1000px; visibility:hidden; white-space:pre; font:${cs.font}; letter-spacing:${cs.letterSpacing}; text-transform:${cs.textTransform};`);
    probe.textContent = this.searchField.value;
    document.body.appendChild(probe);
    let w = probe.offsetWidth + 25;
    probe.remove();
    const max = this.container.offsetWidth;
    if (max && w > max - 10) w = max - 10;
    this.searchField.style.width = `${w}px`;
  }
}
