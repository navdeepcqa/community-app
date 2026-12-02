import { ChangeDetectionStrategy, Component, TemplateRef, inject, Input, viewChild, OnInit } from '@angular/core';
import { LegacyModalService } from '../legacy-modal';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/admin/viewrole/:id` (S3-R001). Port of views/administration/viewrole.html + ViewRoleController.js (permission grid, edit, select all, enable/disable/delete dialogs). */
@Component({
  selector: 'mifos-role-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './role-view.component.html',
})
export class RoleViewComponent extends LegacyScreen implements OnInit {
  /** Route `:id` (`$routeParams.id`). */
  @Input() id?: string;
  private readonly modal = inject(LegacyModalService);
  private readonly deleteTpl = viewChild.required<TemplateRef<Any>>('tpl_deleterole');
  private readonly disableTpl = viewChild.required<TemplateRef<Any>>('tpl_disablerole');
  private readonly enableTpl = viewChild.required<TemplateRef<Any>>('tpl_enablerole');

  permissions: Any = [];
  groupings: Any[] = [];
  formData: Any = {};
  checkboxesChanged = false;
  role: Any;
  isDisabled: Any;
  isAllFunctionsDisabled: Any;
  previousGrouping: Any;
  private bValuesOnly: Any[] = [];
  private tempPermissionUIData: Any = {};
  private loaded = false;

  ngOnInit(): void {
    this.resourceFactory.rolePermissionResource.get({ roleId: this.id }).subscribe((data: Any) => {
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
    for (let i = 0; i < this.permissions.permissions.length; i++) {
      this.bValuesOnly.push(this.formData[this.permissions.permissions[i].code]);
    }
    this.checkboxesChanged = true;
  }

  isRoleEnable(value: Any): Any {
    return this.loaded ? value : undefined;
  }

  editRoles(): void {
    if (this.loaded) this.isDisabled = false;
  }

  disableRolesConfirmation(): void {
    const ref = this.modal.open(this.disableTpl(), {
      $implicit: {
        disableRoles: () =>
          // $resource: a single object passed to a body (POST) action is the body; roleId/command reach the URL through
          // the '@roleId'/'@command' defaults, exactly like the legacy call
          this.resourceFactory.roleResource.disableRoles({}, { roleId: this.id, command: 'disable' }).subscribe(() => {
            ref.close('disableRoles');
            location.href = '#/admin/roles';
          }),
        cancelDisableRole: () => ref.dismiss('cancelDisableRole'),
      },
    });
  }

  enableRolesConfirmation(): void {
    const ref = this.modal.open(this.enableTpl(), {
      $implicit: {
        enableRoles: () =>
          this.resourceFactory.roleResource.enableRoles({}, { roleId: this.id, command: 'enable' }).subscribe(() => {
            ref.close('enableRoles');
            location.href = '#/admin/roles';
          }),
        cancelEnableRole: () => ref.dismiss('cancelEnableRole'),
      },
    });
  }

  deleteRolesConfirmation(): void {
    const ref = this.modal.open(this.deleteTpl(), {
      $implicit: {
        deleteRoles: () =>
          this.resourceFactory.roleResource.deleteRoles({ roleId: this.id }).subscribe(() => {
            ref.close('deleteRoles');
            location.href = '#/admin/roles';
          }),
        cancelDeleteRole: () => ref.dismiss('cancelDeleteRole'),
      },
    });
  }

  cancel(): void {
    this.bridge.reloadRoute();
    this.isDisabled = true;
  }

  submit(): void {
    if (!this.loaded) return;
    this.resourceFactory.rolePermissionResource.update({ roleId: this.id }, { permissions: this.formData }).subscribe(() => {
      this.bridge.reloadRoute();
      // the legacy callback then calls an undefined global `backupCheckValues()` (ReferenceError after the reload is
      // scheduled); the visible outcome is the route reload
      this.checkboxesChanged = false;
      this.isDisabled = true;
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

  permissionName(name: string): string {
    name = (name || '').replace(/_/g, ' ');
    if (this.previousGrouping == 'report') {
      name = name.replace(/READ/g, 'View');
    }
    return name;
  }

  formatName(value: string): Any {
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
    const perms = this.permissions.permissions;
    if (allSelected == false) {
      checkboxes.forEach((c) => (c.checked = true));
      for (const p of perms) this.formData[p.code] = true;
    } else {
      checkboxes.forEach((c, i) => {
        if (i >= 1 || 'ALL_FUNCTIONS' != perms[0].code || !this.isAllFunctionsDisabled) c.checked = false;
      });
      perms.forEach((p: Any, i: number) => {
        if (i >= 1 || 'ALL_FUNCTIONS' != perms[0].code || !this.isAllFunctionsDisabled) this.formData[p.code] = false;
      });
    }
  }

  restoreCheckboxes(): void {
    if (!this.loaded) return;
    for (let i = 0; i < this.bValuesOnly.length; i++) {
      this.formData[this.permissions.permissions[i].code] = this.bValuesOnly[i];
    }
    this.bValuesOnly.length = 0;
    this.checkboxesChanged = false;
  }
}
