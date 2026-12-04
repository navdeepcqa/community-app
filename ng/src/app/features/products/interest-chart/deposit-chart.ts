import { ApiDate, EnumOption, FormValue } from '../common/product-http';

/** An enum value held in a chart slab / incentive (`{id, code, value}`), or `''` on rows added in the form. */
export type OptionRef = Partial<EnumOption> | '' | undefined;

export interface Incentive {
  id?: number;
  entityType?: string | Partial<EnumOption>;
  attributeName?: OptionRef;
  conditionType?: OptionRef;
  attributeValue?: FormValue;
  attributeValueDesc?: FormValue;
  incentiveType?: OptionRef;
  amount?: FormValue;
}

export interface ChartSlab {
  id?: number;
  description?: string;
  periodType?: OptionRef;
  fromPeriod?: FormValue;
  toPeriod?: FormValue;
  amountRangeFrom?: FormValue;
  amountRangeTo?: FormValue;
  annualInterestRate?: FormValue;
  currency?: { name?: string; code?: string; displaySymbol?: string };
  incentives?: Incentive[];
}

/** An interest rate chart as Fineract returns it (with `template=true` also its option lists). */
export interface InterestChart {
  id?: number;
  name?: string;
  description?: string;
  fromDate?: ApiDate;
  endDate?: ApiDate;
  isPrimaryGroupingByAmount?: boolean;
  chartSlabs?: ChartSlab[];
  periodTypes?: EnumOption[];
  entityTypeOptions?: EnumOption[];
  attributeNameOptions?: EnumOption[];
  conditionTypeOptions?: EnumOption[];
  incentiveTypeOptions?: EnumOption[];
  genderOptions?: { id: number; name?: string }[];
  clientTypeOptions?: { id: number; name?: string }[];
  clientClassificationOptions?: { id: number; name?: string }[];
}

/** One chart in a deposit product request (`charts: [...]`). */
export interface ChartBody {
  id?: number;
  name?: string;
  description?: string;
  fromDate?: string;
  endDate?: string;
  isPrimaryGroupingByAmount?: boolean;
  productId?: string | null;
  dateFormat?: string;
  locale?: string;
  chartSlabs?: Record<string, unknown>[];
}

/**
 * How a screen builds chart requests. The six legacy controllers that edit charts (create/edit chart, create/edit
 * fixed and recurring deposit product) each had their own copy of this code with small differences, kept here as
 * options so every request stays exactly as before.
 */
export interface ChartEditorOptions {
  /** Period type of the first slab added to an empty chart: `{}` (product create wizards) or `''`. */
  firstPeriodType: () => OptionRef;
  /** Where the chart id goes in the request: not sent, first key, or after the name. */
  idKey: 'none' | 'first' | 'afterName';
  /** Product id sent inside the chart (create chart screen only). */
  productId?: string | null;
  /** Drop falsy chart fields from the request. */
  dropEmptyChartFields: boolean;
  /** Edit screens: incentives carry `locale`, existing ones send `entityType.id`, removed ones are sent as deletes. */
  editIncentives: boolean;
  /** Opening the incentives dialog of a slab without incentives gives it an empty list (not on recurring deposit edit). */
  initIncentivesOnOpen?: boolean;
  /** Recurring deposit edit left the chart name and description out of the request. */
  omitNameAndDescription?: boolean;
}

export interface IncentiveDialogContext {
  data: InterestChart;
  chartSlab: ChartSlab;
  cancel: () => void;
  addNewRow: () => void;
  removeRow: (index: number) => void;
}

function blank(v: unknown): boolean {
  return v === null || v === undefined || (v as { length?: number }).length == 0;
}

function hasLength(v: unknown): boolean {
  return v !== undefined && ((v as { length?: number }).length as number) > 0;
}

/** `angular.copy` of a slab's period type (plain data). */
function copyOption(v: OptionRef): OptionRef {
  return v && typeof v === 'object' ? { ...v } : v;
}

/** The chart, its dates and its slab/incentive editing, shared by the chart and deposit product screens. */
export class ChartEditor {
  chart: InterestChart = {};
  fromDate: { date?: Date | string } = {};
  endDate: { date?: Date | string } = {};
  isPrimaryGroupingByAmount = false;
  private readonly deletedIncentives: { id?: number; data: { id?: number; delete: string } }[] = [];

  constructor(
    private readonly options: ChartEditorOptions,
    private readonly date: (value: unknown) => string | undefined,
    private readonly locale: () => string,
    private readonly df: () => string,
  ) {}

  /** Edit screens: incentive attribute values come back as text; dates are shown in the user's format. */
  loadChart(chart: InterestChart): void {
    this.chart = chart;
    for (const slab of chart.chartSlabs ?? []) {
      for (const incentive of slab.incentives ?? []) {
        incentive.attributeValue = parseInt(String(incentive.attributeValue));
      }
    }
    if (chart.fromDate) {
      this.fromDate.date = new Date(this.date(chart.fromDate) as string);
    }
    if (chart.endDate) {
      this.endDate.date = new Date(this.date(chart.endDate) as string);
    }
    this.isPrimaryGroupingByAmount = chart.isPrimaryGroupingByAmount as boolean;
  }

  /** "Add row": a new slab continuing the period or amount range of the last one. */
  addNewRow(): void {
    let fromPeriod: FormValue = '';
    let amountRangeFrom: FormValue = '';
    let periodType: OptionRef = this.options.firstPeriodType();
    let toPeriod: FormValue = '';
    let amountRangeTo: FormValue = '';
    if (this.chart.chartSlabs === null || this.chart.chartSlabs === undefined) {
      this.chart.chartSlabs = [];
    } else if (this.chart.chartSlabs.length > 0) {
      const last = this.chart.chartSlabs[this.chart.chartSlabs.length - 1];
      if (this.isPrimaryGroupingByAmount) {
        if (blank(last.toPeriod)) {
          amountRangeFrom = parseFloat(String(last.amountRangeTo)) + 1;
          fromPeriod = blank(last.fromPeriod) ? '' : 1;
        } else {
          amountRangeFrom = last.amountRangeFrom;
          amountRangeTo = last.amountRangeTo;
          fromPeriod = parseInt(String(last.toPeriod)) + 1;
        }
      } else if (blank(last.amountRangeTo)) {
        amountRangeFrom = blank(last.amountRangeFrom) ? '' : 1;
        fromPeriod = parseFloat(String(last.toPeriod)) + 1;
      } else {
        fromPeriod = last.fromPeriod;
        toPeriod = last.toPeriod;
        amountRangeFrom = parseInt(String(last.amountRangeTo)) + 1;
      }
      periodType = copyOption(last.periodType);
    }
    const slab: ChartSlab = { periodType, fromPeriod, amountRangeFrom, incentives: [] };
    if (hasLength(toPeriod)) {
      slab.toPeriod = toPeriod;
    }
    if (hasLength(amountRangeTo)) {
      slab.amountRangeTo = amountRangeTo;
    }
    this.chart.chartSlabs.push(slab);
  }

  removeRow(index: number): void {
    this.chart.chartSlabs?.splice(index, 1);
  }

  /** The chart as sent in `charts: [...]`. */
  chartData(): ChartBody {
    const o = this.options;
    const c = this.chart;
    const body: ChartBody = {};
    if (o.idKey === 'first') body.id = c.id;
    if (!o.omitNameAndDescription) body.name = c.name;
    if (o.idKey === 'afterName') body.id = c.id;
    if (!o.omitNameAndDescription) body.description = c.description;
    body.fromDate = this.date(this.fromDate.date);
    body.endDate = this.date(this.endDate.date);
    body.isPrimaryGroupingByAmount = this.isPrimaryGroupingByAmount;
    if (o.productId !== undefined) body.productId = o.productId;
    body.dateFormat = this.df();
    body.locale = this.locale();
    body.chartSlabs = (c.chartSlabs ?? []).map((slab) => this.slabData(slab));
    if (o.dropEmptyChartFields) {
      for (const key of Object.keys(body) as (keyof ChartBody)[]) {
        if (!body[key]) {
          delete body[key];
        }
      }
    }
    return body;
  }

  private slabData(slab: ChartSlab): Record<string, unknown> {
    const out: Record<string, unknown> = {
      id: slab.id,
      description: slab.description,
      fromPeriod: slab.fromPeriod,
      toPeriod: slab.toPeriod,
      amountRangeFrom: slab.amountRangeFrom,
      amountRangeTo: slab.amountRangeTo,
      annualInterestRate: slab.annualInterestRate,
      locale: this.locale(),
      incentives: this.incentivesData(slab),
    };
    if (slab.periodType != undefined) {
      out['periodType'] = optionId(slab.periodType);
    }
    for (const key of Object.keys(out)) {
      // eslint-disable-next-line eqeqeq
      if (!out[key] && out[key] != 0) {
        delete out[key];
      }
    }
    return out;
  }

  private incentivesData(slab: ChartSlab): Record<string, unknown>[] {
    const rows: Record<string, unknown>[] = (slab.incentives ?? []).map((incentive) => {
      const row: Record<string, unknown> = {
        id: incentive.id,
        entityType: incentive.entityType,
        attributeName: optionId(incentive.attributeName),
        conditionType: optionId(incentive.conditionType),
        attributeValue: incentive.attributeValue,
        incentiveType: optionId(incentive.incentiveType),
        amount: incentive.amount,
      };
      if (this.options.editIncentives) {
        row['locale'] = this.locale();
        if (incentive.id) {
          row['entityType'] = optionId(incentive.entityType as OptionRef);
        }
      }
      return row;
    });
    if (this.options.editIncentives) {
      for (const deleted of this.deletedIncentives) {
        // eslint-disable-next-line eqeqeq
        if (deleted.id == slab.id) {
          rows.push(deleted.data);
        }
      }
    }
    return rows;
  }

  /** The incentives dialog of a slab (its own add/remove row buttons). */
  incentiveDialog(index: number, close: () => void): IncentiveDialogContext {
    const slab = (this.chart.chartSlabs ?? [])[index];
    if (this.options.initIncentivesOnOpen && !slab.incentives) {
      slab.incentives = [];
    }
    return {
      data: this.chart,
      chartSlab: slab,
      cancel: close,
      addNewRow: () =>
        slab.incentives?.push({ entityType: '2', attributeName: '', conditionType: '', attributeValue: '', incentiveType: '', amount: '' }),
      removeRow: (row: number) => {
        if (this.options.editIncentives) {
          this.deletedIncentives.push({ id: slab.id, data: { id: slab.incentives?.[row]?.id, delete: 'true' } });
        }
        slab.incentives?.splice(row, 1);
      },
    };
  }
}

/** `option.id` of an enum held in a slab or incentive (`''` on new rows has none). */
export function optionId(option: OptionRef): number | undefined {
  return option && typeof option === 'object' ? option.id : undefined;
}

/** `option.value` of an enum held in a slab (none on new rows). */
export function optionValue(option: OptionRef): string | undefined {
  return option && typeof option === 'object' ? option.value : undefined;
}

/**
 * `ng-model="row.key.id"` on a select: sets the enum id, creating the object when missing. On new rows the field
 * holds `''`, which AngularJS could not assign into (the assignment failed), so the choice is not stored there either.
 */
export function setOptionId<T extends object>(row: T, key: keyof T, id: number | undefined): void {
  const current = row[key] as unknown;
  if (current === null || current === undefined) {
    (row[key] as unknown) = { id };
  } else if (typeof current === 'object') {
    (current as { id?: number }).id = id;
  }
}

/** View screens' incentives dialog: shows the attribute value when no description was sent. */
export function incentivesForView(slab: ChartSlab): ChartSlab {
  for (const incentive of slab.incentives ?? []) {
    if (!incentive.attributeValueDesc) {
      incentive.attributeValueDesc = incentive.attributeValue;
    }
  }
  return slab;
}
