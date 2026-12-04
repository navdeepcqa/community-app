import { Directive, TemplateRef, ViewChild, inject } from '@angular/core';
import { ChartEditor, ChartEditorOptions, ChartSlab, InterestChart, optionId, optionValue, setOptionId } from '../interest-chart/deposit-chart';
import { DepositKind, DepositProductsApi } from './deposit-products.api';
import { DepositProduct, DepositProductForm, DepositProductTemplate } from './deposit-product.model';
import { ProductFormBase } from './product-form';
import { ProductDialogs } from './product-ui';

/**
 * Shared part of the fixed and recurring deposit product forms (Create/Edit FixedDepositProductController.js and
 * Create/Edit RecurringDepositProductController.js, which were near-identical copies): the product form part plus the
 * interest rate chart with its slabs and incentives.
 */
@Directive()
export abstract class DepositProductFormBase extends ProductFormBase<DepositProductTemplate & Partial<DepositProduct>, DepositProductForm> {
  protected readonly api = inject(DepositProductsApi);
  private readonly dialogs = inject(ProductDialogs);

  @ViewChild('incentive') private incentiveTemplate?: TemplateRef<unknown>;

  protected abstract readonly kind: DepositKind;

  readonly optionId = optionId;
  readonly setOptionId = setOptionId;
  readonly optionValue = optionValue;
  readonly restrictDate = new Date();
  formData: DepositProductForm = {};
  protected editor!: ChartEditor;

  protected createEditor(options: ChartEditorOptions): void {
    this.editor = new ChartEditor(options, (v) => this.fmt.date(v), () => this.fmt.localeCode, () => this.fmt.dateFormat);
  }

  get chart(): InterestChart {
    return this.editor.chart;
  }

  get fromDate(): { date?: Date | string } {
    return this.editor.fromDate;
  }

  get endDate(): { date?: Date | string } {
    return this.editor.endDate;
  }

  get isPrimaryGroupingByAmount(): boolean {
    return this.editor.isPrimaryGroupingByAmount;
  }

  set isPrimaryGroupingByAmount(value: boolean) {
    this.editor.isPrimaryGroupingByAmount = value;
  }

  /** Summary step: the label of a slab's period type. */
  periodTypeLabel(slab: ChartSlab): string | undefined {
    const id = optionId(slab.periodType);
    return id === undefined ? undefined : this.chart.periodTypes?.[id]?.value;
  }

  /** "Add row" link above an empty slab table (`chartSlabs.length < 1`, false while the chart is loading). */
  noSlabs(): boolean {
    const length = this.chart.chartSlabs?.length;
    return length !== undefined && length < 1;
  }

  addNewRow(): void {
    this.editor.addNewRow();
  }

  removeRow(index: number): void {
    this.editor.removeRow(index);
  }

  incentives(index: number): void {
    if (!this.incentiveTemplate) {
      return;
    }
    const ref = this.dialogs.open(this.incentiveTemplate, this.editor.incentiveDialog(index, () => ref.dismiss('cancel')));
  }

  /** Mapping rows, charges, locale and the chart, appended to the form data like the legacy submit. */
  protected completeBody(): void {
    this.completeMappings();
    this.formData.charts = [this.editor.chartData()];
  }
}
