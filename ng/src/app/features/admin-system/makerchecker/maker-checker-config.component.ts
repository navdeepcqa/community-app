import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/admin/viewmctasks` (S3-R004). Port of views/administration/makerchecker.html + MakerCheckerController.js. */
@Component({
  selector: 'mifos-maker-checker-config',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './maker-checker-config.component.html',
})
export class MakerCheckerConfigComponent extends LegacyScreen implements OnInit {
  permissions: Any = [];
  groupings: Any[] = [];
  formData: Any = {};
  isDisabled = true;
  previousGrouping: Any;
  private tempPermissionUIData: Any = {};
  private loaded = false;

  ngOnInit(): void {
    this.resourceFactory.permissionResource.get({ makerCheckerable: true }).subscribe((data: Any) => {
      let currentGrouping = '';
      for (const p of data) {
        if (p.grouping != currentGrouping) {
          currentGrouping = p.grouping;
          this.groupings.push(currentGrouping);
          this.tempPermissionUIData[currentGrouping] = { permissions: [] };
        }
        this.formData[p.code] = p.selected;
        this.tempPermissionUIData[currentGrouping].permissions.push({ code: p.code });
      }
      this.loaded = true;
      // by default show portfolio setting
      this.showPermissions('portfolio');
    });
  }

  showPermissions(grouping: string): void {
    if (!this.loaded) return;
    if (this.previousGrouping) {
      this.tempPermissionUIData[this.previousGrouping] = this.permissions;
    }
    this.permissions = this.tempPermissionUIData[grouping];
    this.previousGrouping = grouping;
  }

  permissionName(name: string): Any {
    if (!this.loaded) return undefined;
    name = (name || '').replace(/_/g, ' ');
    if (this.previousGrouping == 'report') {
      name = name.replace(/READ/g, 'View');
    }
    return name;
  }

  formatName(value: string): Any {
    if (!this.loaded) return undefined;
    let s = value || '';
    if (s.indexOf('portfolio_') > -1) {
      s = s.replace('portfolio_', '');
    }
    if (s.indexOf('transaction_') > -1) {
      const temp = s.split('_');
      s = temp[1] + ' ' + temp[0].charAt(0).toUpperCase() + temp[0].slice(1) + 's';
    }
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  cancel(): void {
    this.isDisabled = true;
  }

  editMCTasks(): void {
    this.isDisabled = false;
  }

  submit(): void {
    this.resourceFactory.permissionResource.update({ makerCheckerable: true }, { permissions: this.formData }).subscribe(() => {
      this.bridge.reloadRoute();
      this.isDisabled = true;
    });
  }
}
