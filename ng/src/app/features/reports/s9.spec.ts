import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { S9_DEAD_ROUTES, S9_ROUTES, S9_SCREENS } from './s9-routes';
import { CKEDITOR, CsvDirective, UibAccordionComponent, UibAccordionGroupComponent, buildCsvUri } from './reports-ui';

describe('S9 route table', () => {
  it('covers all 23 appendix A routes, each screen registered', () => {
    expect(S9_ROUTES.length).toBe(23);
    expect(S9_DEAD_ROUTES.length).toBe(0);
    const ids = new Set(S9_ROUTES.map((r) => r.id));
    for (let i = 1; i <= 23; i++) {
      expect(ids.has('S9-R' + String(i).padStart(3, '0'))).toBe(true);
    }
    for (const r of S9_ROUTES) {
      expect(S9_SCREENS[r.screen], r.screen).toBeTypeOf('function');
    }
  });
});

describe('ng-csv port', () => {
  it('builds the same data: URI as ng-csv buildCsv (rows as arrays or objects, newline after each row)', () => {
    expect(buildCsvUri([['a', 'b'], { x: 1, y: 'two words' }])).toBe(
      encodeURI('data:text/csv;charset=utf-8,"a","b"\n"1","two words"\n'),
    );
    expect(buildCsvUri([])).toBe(encodeURI('data:text/csv;charset=utf-8,'));
  });

  @Component({
    standalone: true,
    imports: [CsvDirective],
    template: '<div class="btn csv-wrap" [mifosCsv]="data"><div class="element">Export</div><a class="hidden-link ng-hide"></a></div>',
  })
  class Host {
    data = [['1', '2']];
  }

  it('points the hidden link at the csv and names it download.csv', () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const a = f.nativeElement.querySelector('a.hidden-link') as HTMLAnchorElement;
    expect(a.getAttribute('download')).toBe('download.csv');
    expect(a.getAttribute('href')).toBe(encodeURI('data:text/csv;charset=utf-8,"1","2"\n'));
  });
});

describe('UI Bootstrap accordion look-alike', () => {
  @Component({
    standalone: true,
    imports: [UibAccordionComponent, UibAccordionGroupComponent],
    template: '<uib-accordion close-others="true"><uib-accordion-group heading="H">body</uib-accordion-group></uib-accordion>',
  })
  class Host {}

  it('renders the group closed (panel-collapse collapse), opening on click', () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const panel = f.nativeElement.querySelector('.panel-group .panel.panel-default .panel-collapse') as HTMLElement;
    expect(panel.classList.contains('in')).toBe(false);
    (f.nativeElement.querySelector('a.accordion-toggle') as HTMLElement).click();
    f.detectChanges();
    expect(panel.classList.contains('in')).toBe(true);
  });
});

describe('template editor adapter (D4)', () => {
  it('exposes CKEDITOR.instances for the ported controllers', () => {
    expect(CKEDITOR.instances).toBeTypeOf('object');
  });
});
