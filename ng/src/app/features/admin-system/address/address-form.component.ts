import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { AddressFieldFlags, AddressFields } from './address-fields';
import { AddressApi, AddressForm, AddressTypeParam, CodeOption } from './address.api';
import { NavigationService } from '../../../core/navigation.service';
import { sameOption } from '../../../shared/forms';

/** Route `#/address/:id` (S3-R053, add a client address). Port of views/administration/AddressForm.html + AddressFormController.js. */
@Component({
  selector: 'mifos-address-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './address-form.component.html',
})
export class AddressFormComponent implements OnInit {
  /** Route `:id` (client id). */
  @Input() id?: string;
  private readonly api = inject(AddressApi);
  private readonly nav = inject(NavigationService);
  readonly sameOption = sameOption;
  readonly fields = new AddressFields();
  formData: AddressForm = {};
  /** The chosen address type (`{}` until chosen, as in the legacy controller). */
  addressTypeId: AddressTypeParam = {};
  editable = false;
  errorDetails: unknown[] | undefined = undefined;

  get enabled(): AddressFieldFlags {
    return this.fields.enabled;
  }
  get addressTypes(): CodeOption[] {
    return this.fields.addressTypes;
  }
  get countryOptions(): CodeOption[] {
    return this.fields.countryOptions;
  }
  get stateOptions(): CodeOption[] {
    return this.fields.stateOptions;
  }

  /** The address type select shows AngularJS's unknown option while the model matches no option. */
  isUnknownType(): boolean {
    return this.addressTypeId == null || !(this.addressTypes || []).includes(this.addressTypeId as CodeOption);
  }

  ngOnInit(): void {
    this.fields.load();
  }

  routeTo(): void {
    this.nav.go('/viewclient/' + this.id);
  }

  isEditRequired(addType: AddressTypeParam): void {
    this.api.list(this.id, addType, true).subscribe((data) => (this.editable = !!data[0]));
  }

  updateaddress(): void {
    this.formData.locale = 'en';
    this.api.update(this.id, this.addressTypeId, this.formData).subscribe(() => this.nav.go('/viewclient/' + this.id));
  }

  submit(): void {
    this.api.create(this.id, this.addressTypeId, this.formData).subscribe(() => this.nav.go('/viewclient/' + this.id));
  }
}
