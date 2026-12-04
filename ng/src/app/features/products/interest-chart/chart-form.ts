import { Directive, TemplateRef, ViewChild } from '@angular/core';
import { ChartScreen } from './chart-screen';
import { ChartEditor, ChartEditorOptions, InterestChart, optionId, setOptionId } from './deposit-chart';
import { ngOptionsCompare } from '../common/product-ui';
import { depositKind } from '../common/deposit-products.api';

/**
 * Create/EditInterestRateChartController.js: the chart form with its slab rows and incentive dialogs. Saving sends
 * the chart inside a deposit product update (`PUT /fixeddepositproducts/:id` or `/recurringdepositproducts/:id`).
 */
@Directive()
export abstract class ChartForm extends ChartScreen {
  @ViewChild('incentive') private incentiveTemplate?: TemplateRef<unknown>;

  readonly cmp = ngOptionsCompare;
  readonly optionId = optionId;
  readonly setOptionId = setOptionId;
  readonly restrictDate = new Date();
  attempted: Record<string, boolean> = {};
  protected editor!: ChartEditor;

  protected createEditor(options: ChartEditorOptions): ChartEditor {
    return new ChartEditor(options, (v) => this.fmt.date(v), () => this.fmt.locale(), () => this.fmt.df());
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

  cancel(): void {
    this.nav.go(this.chartsPath());
  }

  submitInterestRateChartForm(): void {
    const formData = { charts: [this.editor.chartData()] };
    const kind = depositKind(this.productType());
    if (kind) {
      this.api.update(kind, this.productId(), formData).subscribe(() => this.nav.go(this.chartsPath()));
    }
  }
}
