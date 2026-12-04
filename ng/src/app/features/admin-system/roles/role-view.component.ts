import { ChangeDetectionStrategy, Component, Input, OnInit, TemplateRef, inject, viewChild } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { RolesApi } from './roles.api';
import { NavigationService } from '../../../core/navigation.service';
import { TemplateDialogService } from '../../../shared/template-dialog.service';

interface PermissionGroup {
  permissions: { code: string }[];
}

/** Route `#/admin/viewrole/:id` (S3-R001). Port of views/administration/viewrole.html + ViewRoleController.js (permission grid, edit, select all, enable/disable/delete dialogs). */
@Component({
  selector: 'mifos-role-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './role-view.component.html',
})
export class RoleViewComponent implements OnInit {
  /** Route `:id` (`$routeParams.id`). */
  @Input() id?: string;
  private readonly api = inject(RolesApi);
  private readonly nav = inject(NavigationService);
  private readonly modal = inject(TemplateDialogService);
  private readonly deleteTpl = viewChild.required<TemplateRef<{ $implicit: Record<string, () => void> }>>('tpl_deleterole');
  private readonly disableTpl = viewChild.required<TemplateRef<{ $implicit: Record<string, () => void> }>>('tpl_disablerole');
  private readonly enableTpl = viewChild.required<TemplateRef<{ $implicit: Record<string, () => void> }>>('tpl_enablerole');

  /** The permissions of the grouping on screen. */
  permissions: PermissionGroup | undefined;
  groupings: string[] = [];
  formData: Record<string, boolean> = {};
  checkboxesChanged = false;
  role: { name?: string; description?: string; disabled?: boolean } | undefined;
  isDisabled = false;
  isAllFunctionsDisabled: boolean | undefined = false;
  previousGrouping: string | undefined;
  errorDetails: unknown[] | undefined = undefined;
  private bValuesOnly: boolean[] = [];
  private tempPermissionUIData: Record<string, PermissionGroup> = {};
  private loaded = false;

  ngOnInit(): void {
    this.api.permissions(this.id).subscribe((data) => {
      this.role = data;
      this.isDisabled = true;
      this.isAllFunctionsDisabled = false;
      let currentGrouping = '';
      for (const p of data.permissionUsageData) {
        if (p.grouping != currentGrouping) {
          currentGrouping = p.grouping;
          this.groupings.push(currentGrouping);
          this.tempPermissionUIData[currentGrouping] = { permissions: [] };
        }
        this.formData[p.code] = p.selected;
        this.tempPermissionUIData[currentGrouping].permissions.push({ code: p.code });
        this.isAllFunctionsDisabled = this.formData['ALL_FUNCTIONS'];
      }
      this.loaded = true;
      // by default show special permissions
      this.showPermissions('special');
    });
  }

  // The legacy functions below are defined inside the GET callback; before the role loads they do not exist (no-ops).
  backupCheckValues(): void {
    if (!this.loaded) return;
    for (const p of this.group().permissions) {
      this.bValuesOnly.push(this.formData[p.code]);
    }
    this.checkboxesChanged = true;
  }

  isRoleEnable(value: boolean | undefined): boolean | undefined {
    return this.loaded ? value : undefined;
  }

  editRoles(): void {
    if (this.loaded) this.isDisabled = false;
  }

  disableRolesConfirmation(): void {
    const ref = this.modal.open(this.disableTpl(), {
      $implicit: {
        disableRoles: () =>
          this.api.command(this.id, 'disable').subscribe(() => {
            ref.close('disableRoles');
            this.nav.go('/admin/roles');
          }),
        cancelDisableRole: () => ref.dismiss('cancelDisableRole'),
      },
    });
  }

  enableRolesConfirmation(): void {
    const ref = this.modal.open(this.enableTpl(), {
      $implicit: {
        enableRoles: () =>
          this.api.command(this.id, 'enable').subscribe(() => {
            ref.close('enableRoles');
            this.nav.go('/admin/roles');
          }),
        cancelEnableRole: () => ref.dismiss('cancelEnableRole'),
      },
    });
  }

  deleteRolesConfirmation(): void {
    const ref = this.modal.open(this.deleteTpl(), {
      $implicit: {
        deleteRoles: () =>
          this.api.delete(this.id).subscribe(() => {
            ref.close('deleteRoles');
            this.nav.go('/admin/roles');
          }),
        cancelDeleteRole: () => ref.dismiss('cancelDeleteRole'),
      },
    });
  }

  cancel(): void {
    this.nav.reload();
    this.isDisabled = true;
  }

  submit(): void {
    if (!this.loaded) return;
    this.api.updatePermissions(this.id, this.formData).subscribe(() => {
      this.nav.reload();
      // the legacy callback then calls an undefined global `backupCheckValues()` (ReferenceError after the reload is
      // scheduled); the visible outcome is the route reload
      this.checkboxesChanged = false;
      this.isDisabled = true;
    });
  }

  showPermissions(grouping: string): void {
    if (!this.loaded) return;
    if (this.previousGrouping) {
      this.tempPermissionUIData[this.previousGrouping] = this.group();
    }
    this.permissions = this.tempPermissionUIData[grouping];
    this.previousGrouping = grouping;
  }

  permissionName(name: string): string {
    name = (name || '').replace(/_/g, ' ');
    if (this.previousGrouping == 'report') {
      name = name.replace(/READ/g, 'View');
    }
    return name;
  }

  formatName(value: string | undefined): string | undefined {
    if (!this.loaded || value === undefined || value === null) {
      return undefined; // AngularJS renders nothing until the role loads
    }
    let s = value;
    if (s.indexOf('portfolio_') > -1) {
      s = s.replace('portfolio_', '');
    }
    if (s.indexOf('transaction_') > -1) {
      const temp = s.split('_');
      s = temp[1] + ' ' + temp[0].charAt(0).toUpperCase() + temp[0].slice(1) + 's';
    }
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  selectAll(allSelected: boolean): void {
    if (!this.loaded) return;
    const checkboxes = document.getElementsByName('cp') as NodeListOf<HTMLInputElement>;
    const perms = this.group().permissions;
    if (allSelected == false) {
      checkboxes.forEach((c) => (c.checked = true));
      for (const p of perms) this.formData[p.code] = true;
    } else {
      checkboxes.forEach((c, i) => {
        if (i >= 1 || 'ALL_FUNCTIONS' != perms[0].code || !this.isAllFunctionsDisabled) c.checked = false;
      });
      perms.forEach((p, i) => {
        if (i >= 1 || 'ALL_FUNCTIONS' != perms[0].code || !this.isAllFunctionsDisabled) this.formData[p.code] = false;
      });
    }
  }

  restoreCheckboxes(): void {
    if (!this.loaded) return;
    for (let i = 0; i < this.bValuesOnly.length; i++) {
      this.formData[this.group().permissions[i].code] = this.bValuesOnly[i];
    }
    this.bValuesOnly.length = 0;
    this.checkboxesChanged = false;
  }

  private group(): PermissionGroup {
    return this.permissions ?? { permissions: [] };
  }
}
