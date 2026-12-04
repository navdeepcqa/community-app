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
import { LegacyChartComponent } from '../dashboard/legacy-chart.component';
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
import { NumberFormatDirective } from '../organization/number-format.directive';
import { ReportModalTemplateDirective } from './reports-common';
import { AutofocusDirective } from '../../shared/autofocus.directive';

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Slice S9 (Reports & misc.) UI pieces with no shared equivalent yet. Each reproduces the DOM and behaviour of the
 * legacy AngularJS directive it replaces (UI Bootstrap 1.3.2 accordion, ng-csv, the `scroll` directive, the CKEditor
 * template editor → ngx-editor), so the ported templates render the same markup as the baseline. Tabs, collapse,
 * typeahead (shared/ui-bootstrap.ts), ng-show+ng-hide (shared/show-hide.directive.ts) and nvd3 charts
 * (features/dashboard/legacy-chart.component.ts) are the shared versions.
 */

// ---------------------------------------------------------------------------------------------------------------
// <uib-accordion> / <uib-accordion-group heading>  (UI Bootstrap 1.3.2 accordion.html + accordion-group.html)
// ---------------------------------------------------------------------------------------------------------------

@Component({
  selector: 'uib-accordion',
  standalone: true,
  template: '<div role="tablist" class="panel-group"><ng-content /></div>',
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
  template: `<div class="panel panel-default">
  <div role="tab" [id]="headingId" [attr.aria-selected]="isOpen" class="panel-heading" (keypress)="onKey($event)">
    <h4 class="panel-title">
      <a role="button" data-toggle="collapse" href="" [attr.aria-expanded]="isOpen" [attr.aria-controls]="panelId" tabindex="0" class="accordion-toggle" (click)="toggle($event)"><span>{{ heading() }}</span></a>
    </h4>
  </div>
  <div [id]="panelId" [attr.aria-labelledby]="headingId" [attr.aria-hidden]="!isOpen" role="tabpanel" class="panel-collapse collapse" [class.in]="isOpen" [attr.aria-expanded]="isOpen">
    <div class="panel-body"><ng-content /></div>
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
    const $ = (window as any).jQuery;
    if (!$) {
      return;
    }
    const element = $(this.el.nativeElement);
    const anchor = element.find('[data-anchor]');
    let lastWidth = anchor.width();
    element.wrapInner("<div class='div2' />");
    element.wrapInner("<div class='wrapper2' />");
    element.prepend("<br/><div class='wrapper1'><div class='div1'></div></div>");
    const $wrapper1 = element.find('.wrapper1');
    const $div1 = element.find('.div1');
    const $wrapper2 = element.find('.wrapper2');
    const $div2 = element.find('.div2');
    $wrapper1.css({ float: 'left', width: '100%', border: 'none 0px rgba(0, 0, 0, 0)', overflowX: 'scroll', overflowY: 'hidden', height: '20px' });
    $div1.css({ height: '20px' });
    $wrapper2.css({ width: '100%', overflowX: 'scroll' });
    const update = () => {
      $div2.width(anchor.width() + 1);
      $div1.width($div2.width());
      $wrapper1.scroll(() => $wrapper2.scrollLeft($wrapper1.scrollLeft()));
      $wrapper2.scroll(() => $wrapper1.scrollLeft($wrapper2.scrollLeft()));
    };
    this.timer = setInterval(() => {
      if (anchor.width() !== lastWidth) {
        lastWidth = anchor.width();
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
  LegacyChartComponent,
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
