import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, inject, viewChild } from '@angular/core';
import { REPORT_IMPORTS } from '../reports-ui';
import { XbrlReportState } from './reports.api';

/**
 * The editable XBRL table: one row per fact with a `contextRef` (title, the context's scenario text, the value in an
 * input whose id is `<tag>|<contextRef>`). Same markup string the legacy controller handed to jQuery `.html()` (set with `innerHTML`).
 */
export function xbrlTableHtml(xml: Document | undefined): string {
  let html = "<table width='100%' border='1'><tr><th>Title</th><th>Dimension</th><th>Value</th></tr>";
  if (xml) {
    for (const el of Array.from(xml.querySelectorAll('[contextRef]'))) {
      const contextId = el.getAttribute('contextRef') ?? '';
      let context = '';
      for (const c of Array.from(xml.querySelectorAll('*'))) {
        if (c.getAttribute('id') === contextId) {
          context = Array.from(c.getElementsByTagName('scenario')).map((s) => s.textContent ?? '').join('');
          break;
        }
      }
      html += '<tr>';
      html += '<td>' + el.tagName + '</td>';
      html += '<td>' + context + '</td>';
      const inputId = el.tagName + '|' + contextId;
      html += '<td><input type="text" class="report" id="' + inputId + '" value="' + (el.textContent ?? '') + '" ></td>';
      html += '</tr>';
    }
  }
  return html;
}

/**
 * `#/xbrlreport` (S9-R011). Port of `views/reports/xbrlreport.html` + XBRLReportController: the document generated
 * on `#/xbrl` as an editable table; Save downloads the XML.
 */
@Component({
  selector: 'mifos-r-xbrlreport',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: REPORT_IMPORTS,
  templateUrl: './xbrlreport.html',
})
export class XbrlreportComponent implements AfterViewInit {
  private readonly state = inject(XbrlReportState);
  private readonly table = viewChild.required<ElementRef<HTMLElement>>('xbrlreport');

  ngAfterViewInit(): void {
    this.table().nativeElement.innerHTML = xbrlTableHtml(this.state.xmlData);
  }

  saveReport(): void {
    const xml = this.state.xmlData ? new XMLSerializer().serializeToString(this.state.xmlData) : String(undefined);
    window.location.href = 'data:Application/octet-stream;Content-Disposition:attachment;filename=file.xml,' + escape(xml);
  }
}
