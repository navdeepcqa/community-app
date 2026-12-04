import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

/** Keyboard shortcuts listed on the help page (key label, prefix, hotkey part), in baseline order. */
export const HELP_SHORTCUTS: { label: string; prefix: string; key: string }[] = [
  { label: 'label.heading.navigation', prefix: 'ctrl + shift + ', key: 'n' },
  { label: 'label.heading.tasks', prefix: 'ctrl + shift + ', key: 'i' },
  { label: 'label.heading.collectionsheet', prefix: 'ctrl + shift + ', key: 'o' },
  { label: 'label.heading.createclient', prefix: 'ctrl + shift + ', key: 'c' },
  { label: 'label.heading.creategroup', prefix: 'ctrl + shift + ', key: 'g' },
  { label: 'label.heading.createcenter', prefix: 'ctrl + shift + ', key: 'q' },
  { label: 'label.heading.frequentposting', prefix: 'ctrl + shift + ', key: 'f' },
  { label: 'label.heading.closureentries', prefix: 'ctrl + shift + ', key: 'e' },
  { label: 'label.heading.journalentry', prefix: 'ctrl + shift + ', key: 'j' },
  { label: 'label.heading.reports', prefix: 'ctrl + shift + ', key: 'r' },
  { label: 'label.heading.accounting', prefix: 'ctrl + shift + ', key: 'a' },
  { label: 'label.heading.saveorsubmit', prefix: '', key: 'ctrl + s' },
  { label: 'label.heading.runreport', prefix: '', key: 'ctrl + r' },
  { label: 'label.heading.cancel', prefix: 'ctrl + shift + ', key: 'x' },
  { label: 'label.heading.logout', prefix: 'ctrl + shift + ', key: 'l' },
  { label: 'label.heading.search', prefix: '', key: 'alt + x' },
  { label: 'label.heading.help', prefix: 'ctrl + shift + ', key: 'h' },
  { label: 'label.heading.next', prefix: '', key: 'ctrl + n' },
  { label: 'label.heading.prev', prefix: '', key: 'ctrl + p' },
];

/** Route `#/help` (S1-R013). Port of views/help.html (static keyboard-shortcut table). */
@Component({
  selector: 'mifos-help',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe],
  template: `
    <div class="content-container">
      <ul class="breadcrumb">
        <li class="active breadcrumb-item">{{ 'label.anchor.help' | translate }}</li>
      </ul>
      <div class="card">
        <div class="content">
          <div class="toolbar">
            <h4>{{ 'label.anchor.help' | translate }}<i class="fa fa-question-circle"></i></h4>
          </div>
          <br />
          <div class="row">
            <div class="col-sm-7 col-md-7">
              <i class="fa fa-keyboard fa-2x"></i>
              <h3 class="inline bolder">{{ 'label.heading.keyboarshortcuts' | translate }}</h3>
              <table class="table table-bordered view-table">
                @for (s of shortcuts; track s.label) {
                  <tr>
                    <td style="font-weight: normal" class="table-bold-acc">{{ s.label | translate }}</td>
                    <td>
                      <span class="padded-td">{{ s.prefix }}<span class="hotkey">{{ s.key }}</span></span>
                    </td>
                  </tr>
                }
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class HelpComponent {
  readonly shortcuts = HELP_SHORTCUTS;
}
