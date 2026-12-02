import { ChangeDetectionStrategy, Component, OnInit, TemplateRef, inject, viewChild } from '@angular/core';
import { LegacyModalService } from '../legacy-modal';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/entitytoentitymapping` (S3-R032). Port of views/system/entitytoentitymapping.html + EntityToEntityMappingController.js. */
@Component({
  selector: 'mifos-entity-mapping',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './entity-mapping.component.html',
})
export class EntityMappingComponent extends LegacyScreen implements OnInit {
  /** read by the template; never set by the legacy controller (renders empty, as on the baseline) */
  filterText: Any;
  private readonly modal = inject(LegacyModalService);
  private readonly deleteTpl = viewChild.required<TemplateRef<Any>>('tpl_deletemap');
  entityMappings: Any[] = [];
  entityMappingsList: Any;
  formData: Any = {};
  addFormData: Any = {};
  editFormData: Any = {};
  offices: Any[] = [];
  roles: Any[] = [];
  products: Any[] = [];
  savingsproducts: Any[] = [];
  charges: Any[] = [];
  selectedMappingType = 0;
  selectedFromId = 0;
  selectedToId = 0;
  hasClickedFilters = false;
  addScreenFilter = false;
  editScreenFilter = false;
  mapId = 0;
  retrieveById = 0;
  showTableData = false;
  relId: Any;
  mapIdToEdit: Any;
  entityMap: Any;
  editMap: Any;
  inparams: Any;
  restrictDate: Any;

  ngOnInit(): void {
    this.resourceFactory.entityToEntityResource.getAllEntityMapping().subscribe((data: Any) => (this.entityMappings = data));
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
    const rf = this.resourceFactory;
    const offices = () => rf.officeResource.getAllOffices().subscribe((d: Any) => (this.offices = d));
    const loanProducts = () => rf.loanProductResource.getAllLoanProducts().subscribe((d: Any) => (this.products = d));
    const savingsProducts = () => rf.savingsTemplateResource.get(this.inparams).subscribe((d: Any) => (this.savingsproducts = d.productOptions));
    const roles = () => rf.roleResource.getAllRoles().subscribe((d: Any) => (this.roles = d));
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
        rf.chargeResource.getAllCharges().subscribe((d: Any) => (this.charges = d));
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
    this.selectedFromId = this.formData.selectedFromId > 0 ? this.formData.selectedFromId : 0;
    this.selectedToId = this.formData.selectedToId > 0 ? this.formData.selectedToId : 0;
    this.resourceFactory.entityToEntityResource
      .getAllEntityMapping({ mappingId: this.selectedMappingType, fromId: this.selectedFromId, toId: this.selectedToId })
      .subscribe((data: Any) => (this.entityMappingsList = data));
  }

  showAddScreen(selectedMappingType: Any): void {
    this.relId = selectedMappingType;
    this.hasClickedFilters = false;
    this.editScreenFilter = false;
    this.addScreenFilter = true;
    this.fetchRelatedData(this.relId);
    // legacy: `this.addFormData = null`, and AngularJS ng-model re-created the object on the first input
    this.addFormData = {};
  }

  showEditScreen(mapIdToEdit: Any, selectedMappingType: Any): void {
    this.hasClickedFilters = false;
    this.addScreenFilter = false;
    this.editScreenFilter = true;
    this.relId = selectedMappingType;
    this.mapIdToEdit = mapIdToEdit;
    this.resourceFactory.entityMappingResource.getEntityMapValues({ mapId: mapIdToEdit }).subscribe((data: Any) => {
      this.entityMap = data;
      this.editFormData.fromId = this.entityMap[0].fromId;
      this.editFormData.toId = this.entityMap[0].toId;
      if (this.entityMap[0].startDate) {
        this.editFormData.startDate = new Date(this.dateFilter(this.entityMap[0].startDate, this.df));
      }
      if (this.entityMap[0].endDate) {
        this.editFormData.endDate = new Date(this.dateFilter(this.entityMap[0].endDate, this.df));
      }
    });
    this.fetchRelatedData(this.relId);
  }

  deleteMapping(mapId: Any): void {
    const ref = this.modal.open(this.deleteTpl(), {
      $implicit: {
        delete: () =>
          this.resourceFactory.entityMappingResource.delete({ mapId }).subscribe(() => {
            ref.close('delete');
            this.showFilteredData();
          }),
        cancel: () => ref.dismiss('cancel'),
      },
    });
  }

  submit(id: Any): void {
    this.relId = id;
    const startDate = this.dateFilter(this.addFormData.startDate, this.df);
    const endDate = this.dateFilter(this.addFormData.endDate, this.df);
    this.addFormData.locale = this.localeCode;
    this.addFormData.dateFormat = this.df;
    this.addFormData.startDate = startDate;
    this.addFormData.endDate = endDate;
    this.resourceFactory.entityMappingResource.save({ mapId: this.relId }, this.addFormData).subscribe(() => this.showFilteredData());
  }

  submitEdit(editId: Any): void {
    this.editMap = editId;
    const startDate = this.dateFilter(this.editFormData.startDate, this.df);
    const endDate = this.dateFilter(this.editFormData.endDate, this.df);
    this.editFormData.locale = this.localeCode;
    this.editFormData.dateFormat = this.df;
    this.editFormData.startDate = startDate;
    this.editFormData.endDate = endDate;
    this.resourceFactory.entityMappingResource.update({ mapId: this.editMap }, this.editFormData).subscribe(() => this.showFilteredData());
  }

  routeTo(id: Any, relationId: Any): void {
    this.location.path('/editentitymapping/' + id + '/' + relationId);
  }
}
