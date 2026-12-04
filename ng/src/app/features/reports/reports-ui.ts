import {
  AfterContentInit,
  AfterViewInit,
  Component,
  ContentChildren,
  Directive,
  DoCheck,
  ElementRef,
  HostListener,
  OnDestroy,
  QueryList,
  TemplateRef,
  ViewChild,
  ViewEncapsulation,
  effect,
  forwardRef,
  inject,
  input,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Pipe, PipeTransform } from '@angular/core';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { Editor, NgxEditorComponent, NgxEditorMenuComponent } from 'ngx-editor';
import { SelectUnknownDirective } from '../../shared/select-unknown.directive';
import { CollapseDirective, TabDirective, TabsetComponent, TypeaheadDirective } from '../../shared/ui-bootstrap';
import { ChartComponent } from '../dashboard/chart.component';
import { CommonModule } from '@angular/common';
import { NgbTooltip } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';
import { ApiValidateComponent } from '../../shared/api-validate.component';
import { ChosenDirective } from '../../shared/chosen.directive';
import { DatePopDirective } from '../../shared/date-pop.directive';
import { FormValidateComponent } from '../../shared/form-validate.component';
import { HasPermissionDirective } from '../../shared/has-permission.directive';
import { LEGACY_SELECT } from '../../shared/legacy-select';
import { NgOptionsUnknownDirective } from '../../shared/ng-options-unknown.directive';
import { NgTrimDirective } from '../../shared/ng-trim.directive';
import { FORMAT_PIPES } from '../../shared/format/format.pipes';
import { PaginationComponent } from '../../shared/pagination.component';
import { ShowHideDirective } from '../../shared/show-hide.directive';
import { ReportModalTemplateDirective } from './reports-common';
import { AutofocusDirective } from '../../shared/autofocus.directive';
import { NumberFormatDirective } from '../../shared/number-format.directive';

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Slice S9 (Reports & misc.) UI pieces with no shared equivalent yet. Each reproduces the DOM and behaviour of the
 * legacy AngularJS directive it replaces (UI Bootstrap 1.3.2 accordion, ng-csv, the `scroll` directive, the CKEditor
 * template editor → ngx-editor), so the ported templates render the same markup as the baseline. Tabs, collapse,
 * typeahead (shared/ui-bootstrap.ts), ng-show+ng-hide (shared/show-hide.directive.ts) and the charts
 * (features/dashboard/chart.component.ts, Chart.js since S11 B2) are the shared versions.
 */

// ---------------------------------------------------------------------------------------------------------------
// <uib-accordion> / <uib-accordion-group heading>  (UI Bootstrap 1.3.2 accordion.html + accordion-group.html)
// ---------------------------------------------------------------------------------------------------------------

@Component({
  selector: 'uib-accordion',
  standalone: true,
  template: '<div role="tablist" class="accordion"><ng-content /></div>',
})
export class UibAccordionComponent {
  readonly closeOthers = input<unknown>(undefined, { alias: 'close-others' });
  private readonly groups: UibAccordionGroupComponent[] = [];

  add(g: UibAccordionGroupComponent): void {
    this.groups.push(g);
  }

  remove(g: UibAccordionGroupComponent): void {
    this.groups.splice(this.groups.indexOf(g), 1);
  }

  opened(g: UibAccordionGroupComponent): void {
    const v = this.closeOthers();
    if (v === undefined || v === 'false' || v === false) {
      return;
    }
    for (const o of this.groups) {
      if (o !== g) {
        o.isOpen = false;
      }
    }
  }
}

let accordionSeq = 0;

@Component({
  selector: 'uib-accordion-group',
  standalone: true,
  template: `<div class="card border">
  <div role="tab" [id]="headingId" [attr.aria-selected]="isOpen" class="card-header" (keypress)="onKey($event)">
    <h4 class="card-title">
      <a role="button" data-toggle="collapse" href="" [attr.aria-expanded]="isOpen" [attr.aria-controls]="panelId" tabindex="0" class="accordion-toggle" (click)="toggle($event)"><span>{{ heading() }}</span></a>
    </h4>
  </div>
  <div [id]="panelId" [attr.aria-labelledby]="headingId" [attr.aria-hidden]="!isOpen" role="tabpanel" class="panel-collapse collapse" [class.show]="isOpen" [attr.aria-expanded]="isOpen">
    <div class="card-body"><ng-content /></div>
  </div>
</div>`,
})
export class UibAccordionGroupComponent implements OnDestroy {
  readonly heading = input<string>('');
  isOpen = false;
  readonly headingId = 'accordiongroup-' + ++accordionSeq + '-tab';
  readonly panelId = 'accordiongroup-' + accordionSeq + '-panel';
  private readonly parent = inject(UibAccordionComponent, { optional: true });

  constructor() {
    this.parent?.add(this);
  }

  toggle(e?: Event): void {
    e?.preventDefault();
    this.isOpen = !this.isOpen;
    if (this.isOpen) {
      this.parent?.opened(this);
    }
  }

  onKey(e: KeyboardEvent): void {
    if (e.which === 32 || e.which === 13) {
      this.toggle(e);
    }
  }

  ngOnDestroy(): void {
    this.parent?.remove(this);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// ng-csv="data"  (modules/csv.js, `replace: true`: the button becomes `div.csv-wrap > div.element + a.hidden-link`)
// ---------------------------------------------------------------------------------------------------------------

/** Builds exactly the `data:` URI of ng-csv's buildCsv (no header attribute is used in the app). */
export function buildCsvUri(data: any): string {
  let csv = 'data:text/csv;charset=utf-8,';
  const rows: any[] = Array.isArray(data) ? data : data && typeof data === 'object' ? Object.values(data) : [];
  rows.forEach((row, index) => {
    const info = Array.isArray(row) ? row : row && typeof row === 'object' ? Object.values(row) : [];
    const line = '"' + info.join('","') + '"';
    csv += index < rows.length ? line + '\n' : line;
  });
  return encodeURI(csv);
}

@Directive({ selector: '[mifosCsv]', standalone: true })
export class CsvDirective implements DoCheck {
  readonly mifosCsv = input<any>(undefined);
  readonly filename = input<string | undefined>(undefined);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private last = '';

  ngDoCheck(): void {
    const uri = buildCsvUri(this.mifosCsv());
    if (uri !== this.last) {
      this.last = uri;
      const link = this.el.nativeElement.querySelector<HTMLAnchorElement>('a.hidden-link');
      if (link) {
        link.setAttribute('href', uri);
        link.setAttribute('download', this.filename() || 'download.csv');
      }
    }
  }

  @HostListener('click', ['$event'])
  onClick(e: Event): void {
    const t = e.target as HTMLElement;
    if (t.closest('div.element') && this.el.nativeElement.contains(t)) {
      this.el.nativeElement.querySelector<HTMLAnchorElement>('a.hidden-link')?.click();
    }
  }
}

// ---------------------------------------------------------------------------------------------------------------
// scroll (directives/ScrollbarTopDirective.js): a second, synced horizontal scrollbar above a wide table
// ---------------------------------------------------------------------------------------------------------------

@Directive({ selector: '[mifosScrollTop]', standalone: true })
export class ScrollTopDirective implements AfterViewInit, OnDestroy {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private timer: any;

  ngAfterViewInit(): void {
    // Same DOM as the jQuery version: the content is wrapped in `.wrapper2 > .div2`, and `<br/>` + `.wrapper1 > .div1`
    // (the top scrollbar) are prepended; both scroll containers are kept in sync.
    const element = this.el.nativeElement;
    const anchor = element.querySelector<HTMLElement>('[data-anchor]');
    const width = (el: HTMLElement | null) => (el ? el.getBoundingClientRect().width : 0);
    let lastWidth = width(anchor);
    const wrap = (cls: string) => {
      const div = document.createElement('div');
      div.className = cls;
      while (element.firstChild) div.appendChild(element.firstChild);
      element.appendChild(div);
      return div;
    };
    const div2 = wrap('div2');
    const wrapper2 = wrap('wrapper2');
    const wrapper1 = document.createElement('div');
    wrapper1.className = 'wrapper1';
    const div1 = document.createElement('div');
    div1.className = 'div1';
    wrapper1.appendChild(div1);
    element.prepend(document.createElement('br'), wrapper1);
    Object.assign(wrapper1.style, { float: 'left', width: '100%', border: 'none 0px rgba(0, 0, 0, 0)', overflowX: 'scroll', overflowY: 'hidden', height: '20px' });
    div1.style.height = '20px';
    Object.assign(wrapper2.style, { width: '100%', overflowX: 'scroll' });
    wrapper1.addEventListener('scroll', () => (wrapper2.scrollLeft = wrapper1.scrollLeft));
    wrapper2.addEventListener('scroll', () => (wrapper1.scrollLeft = wrapper2.scrollLeft));
    const update = () => {
      div2.style.width = `${width(anchor) + 1}px`;
      div1.style.width = div2.style.width;
    };
    this.timer = setInterval(() => {
      if (width(anchor) !== lastWidth) {
        lastWidth = width(anchor);
        update();
      }
    }, 650);
    update();
  }

  ngOnDestroy(): void {
    clearInterval(this.timer);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Template editor (decision D4): ngx-editor replaces the CKEditor 4 `ck-Editor` textarea
// ---------------------------------------------------------------------------------------------------------------

/** What the legacy template controllers call on `CKEDITOR.instances.templateeditor`. */
export interface RichTextInstance {
  setData(html: string): void;
  getData(): string;
  insertText(text: string): void;
  insertHtml(html: string): void;
}

/**
 * Drop-in for the `CKEDITOR` global the template controllers use (`CKEDITOR.instances.templateeditor.*`), backed by
 * the ngx-editor instances on the page. The ported controllers import this name, so they no longer touch CKEditor.
 */
export const CKEDITOR: { instances: Record<string, RichTextInstance> } = { instances: {} };

@Component({
  selector: 'mifos-rich-text',
  standalone: true,
  imports: [NgxEditorComponent, NgxEditorMenuComponent, FormsModule],
  template: `<div class="mifos-rich-text" [attr.id]="editorId()">
  <ngx-editor-menu [editor]="editor" />
  <ngx-editor [editor]="editor" [ngModel]="html" (ngModelChange)="changed($event)" outputFormat="html" />
</div>`,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => RichTextComponent), multi: true }],
  encapsulation: ViewEncapsulation.None,
  // ngx-editor's selected-dropdown text (#1a73e8 on #e8f0fe) is 3.9:1; darkened to meet WCAG AA 4.5:1 (axe color-contrast).
  styles: ['.mifos-rich-text { --ngx-editor-menu-item-active-color: #1558b0; }'],
})
export class RichTextComponent implements ControlValueAccessor, OnDestroy {
  readonly editorId = input('templateeditor');
  readonly editor = new Editor();
  html = '';
  private onChange: (v: string) => void = () => undefined;

  constructor() {
    effect(() => {
      CKEDITOR.instances[this.editorId()] = {
        setData: (h: string) => this.setData(h),
        getData: () => this.getData(),
        insertText: (t: string) => this.insertText(t),
        insertHtml: (h: string) => this.insertHtml(h),
      };
    });
  }

  setData(h: string): void {
    this.html = h ?? '';
    this.editor.setContent(this.html);
  }

  getData(): string {
    return this.html;
  }

  insertText(t: string): void {
    this.editor.commands.focus().insertText(t).exec();
  }

  insertHtml(h: string): void {
    this.editor.commands.focus().insertHTML(h ?? '').exec();
  }

  changed(v: string): void {
    this.html = v ?? '';
    this.onChange(this.html);
  }

  writeValue(value: unknown): void {
    this.html = value == null ? '' : String(value);
    this.editor.setContent(this.html);
  }

  registerOnChange(fn: (v: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(): void {
    /* not used */
  }

  ngOnDestroy(): void {
    if (CKEDITOR.instances[this.editorId()]) {
      delete CKEDITOR.instances[this.editorId()];
    }
    this.editor.destroy();
  }
}

/**
 * `ng-src="{{baseURL}}"` on the report iframe: the controller hands over a `$sce.trustAsResourceUrl(blob:…)` value
 * (the Pentaho output it fetched), which AngularJS trusts. Angular's sanitizer needs the same explicit trust.
 */
@Pipe({ name: 'legacyResourceUrl', standalone: true })
export class LegacyResourceUrlPipe implements PipeTransform {
  private readonly san = inject(DomSanitizer);
  transform(v: unknown): SafeResourceUrl | null {
    const url = v == null ? '' : String(v);
    // `ng-src="{{''}}"` leaves the iframe without a src attribute; null removes the attribute here too.
    return url ? this.san.bypassSecurityTrustResourceUrl(url) : null;
  }
}

/** `ng-bind-html` of a `$sce.trustAsHtml(...)` value: rendered as trusted HTML, as AngularJS does. */
@Pipe({ name: 'legacyTrustedHtml', standalone: true })
export class LegacyTrustedHtmlPipe implements PipeTransform {
  private readonly san = inject(DomSanitizer);
  transform(v: unknown): ReturnType<DomSanitizer['bypassSecurityTrustHtml']> | string {
    return v == null ? '' : this.san.bypassSecurityTrustHtml(String(v));
  }
}

/** Everything the S9 screens' templates use (S11: shared helpers only, no compatibility base). */
export const REPORT_IMPORTS = [
  CommonModule,
  FormsModule,
  TranslatePipe,
  NgbTooltip,
  ...FORMAT_PIPES,
  ApiValidateComponent,
  FormValidateComponent,
  HasPermissionDirective,
  ChosenDirective,
  DatePopDirective,
  NumberFormatDirective,
  NgTrimDirective,
  PaginationComponent,
  ShowHideDirective,
  ...LEGACY_SELECT,
  NgOptionsUnknownDirective,
  AutofocusDirective,
  ReportModalTemplateDirective,
  // shared (S1/S3): ui-bootstrap tabs, collapse and typeahead; nvd3 charts through the legacy directives
  TabsetComponent,
  TabDirective,
  CollapseDirective,
  TypeaheadDirective,
  ChartComponent,
  SelectUnknownDirective,
  // S9 only
  UibAccordionComponent,
  UibAccordionGroupComponent,
  CsvDirective,
  ScrollTopDirective,
  RichTextComponent,
  LegacyResourceUrlPipe,
  LegacyTrustedHtmlPipe,
];
