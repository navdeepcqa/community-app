import { ChangeDetectionStrategy, Component, OnInit, TemplateRef, inject, viewChild } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { EntityMapping, EntityMappingType, Mappable, MappingApi, MappingForm } from './mapping.api';
import { NavigationService } from '../../../core/navigation.service';
import { FormatService, injectDateFormatter } from '../../../shared/format/format.service';
import { sameOption } from '../../../shared/forms';
import { TemplateDialogService } from '../../../shared/template-dialog.service';

interface ConfirmDialog {
  delete(): void;
  cancel(): void;
}

/** Route `#/entitytoentitymapping` (S3-R032). Port of views/system/entitytoentitymapping.html + EntityToEntityMappingController.js. */
@Component({
  selector: 'mifos-entity-mapping',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './entity-mapping.component.html',
})
export class EntityMappingComponent implements OnInit {
  /** read by the template; never set by the legacy controller (renders empty, as on the baseline) */
  filterText: string | undefined;
  private readonly api = inject(MappingApi);
  private readonly nav = inject(NavigationService);
  private readonly prefs = inject(FormatService);
  private readonly date = injectDateFormatter();
  private readonly modal = inject(TemplateDialogService);
  readonly sameOption = sameOption;
  private readonly deleteTpl = viewChild.required<TemplateRef<{ $implicit: ConfirmDialog }>>('tpl_deletemap');
  entityMappings: EntityMappingType[] = [];
  entityMappingsList: EntityMapping[] = [];
  /** Filter: chosen from/to ids. */
  formData: { selectedFromId?: number; selectedToId?: number } = {};
  addFormData: MappingForm = {};
  editFormData: MappingForm = {};
  offices: Mappable[] = [];
  roles: Mappable[] = [];
  products: Mappable[] = [];
  savingsproducts: Mappable[] = [];
  charges: Mappable[] = [];
  selectedMappingType = 0;
  selectedFromId = 0;
  selectedToId = 0;
  hasClickedFilters = false;
  addScreenFilter = false;
  editScreenFilter = false;
  mapId = 0;
  retrieveById = 0;
  showTableData = false;
  relId = 0;
  mapIdToEdit: number | undefined;
  entityMap: EntityMapping[] | undefined;
  editMap: number | undefined;
  errorDetails: unknown[] | undefined = undefined;
  restrictDate: Date | undefined;

  ngOnInit(): void {
    this.api.types().subscribe((data) => (this.entityMappings = data));
  }

  showFilters(id: number): void {
    this.selectedMappingType = id;
    this.hasClickedFilters = false;
    this.addScreenFilter = false;
    this.editScreenFilter = false;
    this.fetchRelatedData(this.selectedMappingType);
    this.selectedFromId = 0;
    this.selectedToId = 0;
  }

  cancelOperation(): void {
    this.showFilteredData();
  }

  fetchRelatedData(id: number): void {
    this.retrieveById = id;
    const offices = () => this.api.offices().subscribe((d) => (this.offices = d));
    const loanProducts = () => this.api.loanProducts().subscribe((d) => (this.products = d));
    const savingsProducts = () => this.api.savingsProducts().subscribe((d) => (this.savingsproducts = d.productOptions));
    const roles = () => this.api.roles().subscribe((d) => (this.roles = d));
    switch (this.retrieveById) {
      case 1:
        offices();
        loanProducts();
        break;
      case 2:
        offices();
        savingsProducts();
        break;
      case 3:
        offices();
        this.api.charges().subscribe((d) => (this.charges = d));
        break;
      case 4:
        roles();
        loanProducts();
        break;
      case 5:
        roles();
        savingsProducts();
        break;
    }
  }

  showFilteredData(): void {
    this.hasClickedFilters = true;
    this.addScreenFilter = false;
    this.editScreenFilter = false;
    this.selectedFromId = (this.formData.selectedFromId ?? 0) > 0 ? this.formData.selectedFromId! : 0;
    this.selectedToId = (this.formData.selectedToId ?? 0) > 0 ? this.formData.selectedToId! : 0;
    this.api
      .mappings(this.selectedMappingType, this.selectedFromId, this.selectedToId)
      .subscribe((data) => (this.entityMappingsList = data));
  }

  showAddScreen(selectedMappingType: number): void {
    this.relId = selectedMappingType;
    this.hasClickedFilters = false;
    this.editScreenFilter = false;
    this.addScreenFilter = true;
    this.fetchRelatedData(this.relId);
    // legacy: `this.addFormData = null`, and AngularJS ng-model re-created the object on the first input
    this.addFormData = {};
  }

  showEditScreen(mapIdToEdit: number, selectedMappingType: number): void {
    this.hasClickedFilters = false;
    this.addScreenFilter = false;
    this.editScreenFilter = true;
    this.relId = selectedMappingType;
    this.mapIdToEdit = mapIdToEdit;
    this.api.get(mapIdToEdit).subscribe((data) => {
      this.entityMap = data;
      this.editFormData.fromId = this.entityMap[0].fromId;
      this.editFormData.toId = this.entityMap[0].toId;
      if (this.entityMap[0].startDate) {
        this.editFormData.startDate = new Date(this.date(this.entityMap[0].startDate, this.prefs.dateFormat));
      }
      if (this.entityMap[0].endDate) {
        this.editFormData.endDate = new Date(this.date(this.entityMap[0].endDate, this.prefs.dateFormat));
      }
    });
    this.fetchRelatedData(this.relId);
  }

  deleteMapping(mapId: number): void {
    const ref = this.modal.open(this.deleteTpl(), {
      $implicit: {
        delete: () =>
          this.api.delete(mapId).subscribe(() => {
            ref.close('delete');
            this.showFilteredData();
          }),
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }

  submit(id: number): void {
    this.relId = id;
    const startDate = this.date(this.addFormData.startDate, this.prefs.dateFormat);
    const endDate = this.date(this.addFormData.endDate, this.prefs.dateFormat);
    this.addFormData.locale = this.prefs.localeCode;
    this.addFormData.dateFormat = this.prefs.dateFormat;
    this.addFormData.startDate = startDate;
    this.addFormData.endDate = endDate;
    this.api.create(this.relId, this.addFormData).subscribe(() => this.showFilteredData());
  }

  submitEdit(editId: number | undefined): void {
    this.editMap = editId;
    const startDate = this.date(this.editFormData.startDate, this.prefs.dateFormat);
    const endDate = this.date(this.editFormData.endDate, this.prefs.dateFormat);
    this.editFormData.locale = this.prefs.localeCode;
    this.editFormData.dateFormat = this.prefs.dateFormat;
    this.editFormData.startDate = startDate;
    this.editFormData.endDate = endDate;
    this.api.update(this.editMap, this.editFormData).subscribe(() => this.showFilteredData());
  }

  routeTo(id: number, relationId: number): void {
    this.nav.go('/editentitymapping/' + id + '/' + relationId);
  }
}
