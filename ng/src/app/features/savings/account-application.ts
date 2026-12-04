import { EnumOption } from './savings-shared';
import { SavingsCharge } from './savings.models';
import { FormatService } from '../../shared/format/format.service';

/**
 * Shared logic of the savings, fixed deposit, recurring deposit and GSIM application forms (create, edit, add member):
 * charges (with their month-day and due dates), entity datatables and the deposit interest rate chart, as the legacy
 * controllers did them.
 */

/** A charge of an application form: the charge definition plus the values the user edits. */
export interface ApplicationCharge extends Omit<SavingsCharge, 'feeOnMonthDay' | 'dueDate'> {
  feeOnMonthDay?: Date | string | (number | string)[];
  dueDate?: Date | string | number[];
  chargeTimeTypeOptions?: EnumOption[];
}

export interface ChargeRequest {
  chargeId?: number;
  amount?: number;
  feeOnMonthDay?: string;
  dueDate?: string;
  feeInterval?: number;
}

/** `new Date(dateFilter(value, df))`: the date filter leaves Fineract arrays as they are, which `Date` then parses. */
export function legacyDate(fmt: FormatService, value: unknown): Date {
  return new Date(String(fmt.date(value)));
}

/** `feeOnMonthDay.push(2013); feeOnMonthDay = new Date(dateFilter(feeOnMonthDay, df))`. */
export function monthDayToDate(fmt: FormatService, charge: ApplicationCharge, year: number | string = 2013): void {
  if (Array.isArray(charge.feeOnMonthDay)) {
    charge.feeOnMonthDay.push(year);
  }
  charge.feeOnMonthDay = legacyDate(fmt, charge.feeOnMonthDay);
}

/** The product template's charges (changeProduct): annual fees with a month-day get a date. */
export function prepareTemplateCharges(fmt: FormatService, charges: ApplicationCharge[] | undefined): ApplicationCharge[] {
  for (const charge of charges ?? []) {
    if (charge.chargeTimeType?.value === 'Annual Fee' && charge.feeOnMonthDay) {
      monthDayToDate(fmt, charge, '2013');
    }
  }
  return charges ?? [];
}

/** A charge added from the charge list (addCharge): annual and monthly fees with a month-day get a date. */
export function prepareAddedCharge(fmt: FormatService, data: ApplicationCharge): ApplicationCharge {
  data.chargeId = data.id;
  const type = data.chargeTimeType?.value;
  if ((type == 'Annual Fee' || type == 'Monthly Fee') && data.feeOnMonthDay) {
    monthDayToDate(fmt, data);
  }
  return data;
}

/** The account's charges when editing: month-days and due dates become dates (weekly due dates too when `weekly`). */
export function prepareAccountCharges(fmt: FormatService, charges: ApplicationCharge[], weekly: boolean): ApplicationCharge[] {
  for (const charge of charges) {
    const type = charge.chargeTimeType?.value;
    if (type == 'Annual Fee' || type == 'Monthly Fee') {
      monthDayToDate(fmt, charge);
    } else if (type == 'Specified due date' || (weekly && type == 'Weekly Fee')) {
      charge.dueDate = legacyDate(fmt, charge.dueDate);
    }
  }
  return charges;
}

/** The `charges` of the request: month-day, due date and interval by charge time (weekly fees only when `weekly`). */
export function chargeRequests(fmt: FormatService, charges: ApplicationCharge[], weekly: boolean): ChargeRequest[] {
  return charges.map((c) => {
    const type = c.chargeTimeType?.value;
    const base = { chargeId: c.chargeId, amount: c.amount };
    if (type == 'Annual Fee') {
      return { ...base, feeOnMonthDay: fmt.date(c.feeOnMonthDay, 'dd MMMM') };
    } else if (type == 'Specified due date') {
      return { ...base, dueDate: fmt.date(c.dueDate) };
    } else if (weekly && (type == 'Weekly Fee' || c.chargeTimeType?.code == 'chargeTimeType.weeklyFee')) {
      return { ...base, dueDate: fmt.date(c.dueDate), feeInterval: c.feeInterval };
    } else if (type == 'Monthly Fee') {
      return { ...base, feeOnMonthDay: fmt.date(c.feeOnMonthDay, 'dd MMMM'), feeInterval: c.feeInterval };
    }
    return base;
  });
}

// ----- entity datatables -------------------------------------------------------------------------------------------------

export interface ColumnHeader {
  columnName: string;
  columnDisplayType?: string;
  columnType?: string;
  isColumnNullable?: boolean;
  columnValues?: { id: number; value?: string }[];
  columnCode?: string;
}

export interface EntityDatatable {
  registeredTableName: string;
  columnHeaderData: ColumnHeader[];
}

/** One datatable entry of the request; the values depend on the datatable's columns. */
export interface DatatableEntry {
  registeredTableName?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- column values are typed by the datatable definition
  data: Record<string, any>;
}

/** legacy `fieldType(type)`: the input kind for a column display type. */
export function fieldType(type: string | undefined): string {
  if (!type) {
    return '';
  }
  if (type == 'CODELOOKUP' || type == 'CODEVALUE') {
    return 'SELECT';
  }
  return type == 'DATE' || type == 'DATETIME' || type == 'BOOLEAN' ? type : 'TEXT';
}

/** legacy `updateColumnHeaders`: drop the `id` column and the entity key column. */
function updateColumnHeaders(columnHeaderData: ColumnHeader[]): void {
  if (columnHeaderData[0]?.columnName == 'id') {
    columnHeaderData.splice(0, 1);
  }
  const colName = columnHeaderData[0]?.columnName;
  if (['client_id', 'office_id', 'group_id', 'center_id', 'loan_id', 'savings_account_id'].includes(colName)) {
    columnHeaderData.splice(0, 1);
  }
}

/** legacy `handleDatatables`: one request entry (with `locale`) and one date-entry holder per datatable. */
export function handleDatatables(datatables: EntityDatatable[] | undefined, locale: string, formData: { datatables?: DatatableEntry[] }, formDat: { datatables: DatatableEntry[] }): number {
  if (!datatables || datatables.length === 0) {
    return 1;
  }
  formData.datatables = [];
  formDat.datatables = [];
  datatables.forEach((datatable, index) => {
    updateColumnHeaders(datatable.columnHeaderData);
    for (const col of datatable.columnHeaderData) {
      formDat.datatables[index] ??= { data: {} };
      formData.datatables![index] ??= { registeredTableName: datatable.registeredTableName, data: { locale } };
      if (col.columnDisplayType == 'DATETIME') {
        formDat.datatables[index].data[col.columnName] = {};
      }
    }
  });
  return datatables.length + 1;
}

/** Submit: DATE and DATETIME column values formatted into the request entries (with their `dateFormat`). */
export function formatDatatableDates(fmt: FormatService, datatables: EntityDatatable[], formData: { datatables?: DatatableEntry[] }, formDat: { datatables: DatatableEntry[] }): void {
  const tf = 'HH:mm';
  const dateFormat = fmt.dateFormat + ' ' + tf;
  datatables.forEach((datatable, index) => {
    for (const col of datatable.columnHeaderData) {
      const entered = formDat.datatables[index]?.data[col.columnName];
      const target = formData.datatables![index];
      if (col.columnDisplayType == 'DATE') {
        if (entered !== undefined) {
          target.data[col.columnName] = fmt.date(entered, dateFormat);
          target.data['dateFormat'] = dateFormat;
        }
      } else if (col.columnDisplayType == 'DATETIME') {
        if (entered?.date !== undefined && entered?.time !== undefined) {
          target.data[col.columnName] = fmt.date(entered.date) + ' ' + fmt.date(entered.time, tf);
          target.data['dateFormat'] = dateFormat;
        }
      }
    }
  });
}

// ----- deposit interest rate chart -----------------------------------------------------------------------------------------

export interface Incentive {
  id?: number;
  entityType?: EnumOption | string;
  attributeName?: EnumOption | string;
  conditionType?: EnumOption | string;
  attributeValue?: string | number;
  attributeValueDesc?: string | number;
  incentiveType?: EnumOption | string;
  amount?: number | string;
}

export interface ChartSlab {
  id?: number;
  description?: string;
  /** The API's period type; `''` (or a copy of the previous one) on a new row. */
  periodType?: EnumOption;
  fromPeriod?: number | string;
  toPeriod?: number | string;
  amountRangeFrom?: number | string;
  amountRangeTo?: number | string;
  annualInterestRate?: number | string;
  incentives?: Incentive[];
}

export interface InterestRateChart {
  id?: number;
  name?: string;
  description?: string;
  fromDate?: number[];
  endDate?: number[];
  isPrimaryGroupingByAmount?: boolean;
  chartSlabs?: ChartSlab[];
  periodTypes?: EnumOption[];
  entityTypeOptions?: EnumOption[];
  attributeNameOptions?: EnumOption[];
  conditionTypeOptions?: EnumOption[];
  incentiveTypeOptions?: EnumOption[];
  genderOptions?: EnumOption[];
  ageOptions?: EnumOption[];
  clientTypeOptions?: EnumOption[];
  clientClassificationOptions?: EnumOption[];
}

type Loose = Record<string, unknown>;

function dropFalsy(obj: Loose, keepZero: boolean): void {
  for (const [k, v] of Object.entries(obj)) {
    if (!v && !(keepZero && v == 0)) {
      delete obj[k];
    }
  }
}

function idOf(v: EnumOption | string | undefined): unknown {
  return typeof v === 'object' && v !== null ? v.id : undefined;
}

/** `copyChartData`: the chart of the request (empty values removed). */
export function chartRequest(fmt: FormatService, chart: InterestRateChart, fromDate: Date | undefined, endDate: Date | undefined): Loose {
  const slabs = (chart.chartSlabs ?? []).map((slab) => {
    const data: Loose = {
      id: slab.id,
      description: slab.description,
      fromPeriod: slab.fromPeriod,
      toPeriod: slab.toPeriod,
      amountRangeFrom: slab.amountRangeFrom,
      amountRangeTo: slab.amountRangeTo,
      annualInterestRate: slab.annualInterestRate,
      locale: fmt.localeCode,
      incentives: (slab.incentives ?? []).map((i) => ({
        id: i.id,
        entityType: i.entityType,
        attributeName: idOf(i.attributeName),
        conditionType: idOf(i.conditionType),
        attributeValue: i.attributeValue,
        incentiveType: idOf(i.incentiveType),
        amount: i.amount,
      })),
    };
    if (slab.periodType != undefined) {
      data['periodType'] = idOf(slab.periodType);
    }
    dropFalsy(data, true);
    return data;
  });
  const out: Loose = {
    id: chart.id,
    name: chart.name,
    description: chart.description,
    fromDate: fmt.date(fromDate),
    endDate: fmt.date(endDate),
    isPrimaryGroupingByAmount: chart.isPrimaryGroupingByAmount,
    dateFormat: fmt.dateFormat,
    locale: fmt.localeCode,
    chartSlabs: slabs,
    isActiveChart: 'true',
  };
  dropFalsy(out, false);
  return out;
}

/** `removeEmptyValues`: top-level null, undefined and '' values removed (except the `keep` keys). */
export function removeEmptyValues<T extends object>(obj: T, keep: string[] = []): T {
  for (const [k, v] of Object.entries(obj)) {
    if ((v === null || v === undefined || v === '') && !keep.includes(k)) {
      delete (obj as Loose)[k];
    }
  }
  return obj;
}

/** legacy `addNewRow`: a chart slab continuing from the last one. */
export function addChartRow(chart: InterestRateChart): void {
  let fromPeriod: number | string = '';
  let amountRangeFrom: number | string = '';
  let periodType = '' as unknown as EnumOption | undefined;
  if (chart.chartSlabs === null || chart.chartSlabs === undefined) {
    chart.chartSlabs = [];
  } else if (chart.chartSlabs.length > 0) {
    const last = structuredClone(chart.chartSlabs[chart.chartSlabs.length - 1]);
    fromPeriod = parseInt(String(last.toPeriod)) + 1;
    amountRangeFrom = parseFloat(String(last.amountRangeTo)) + 1;
    periodType = structuredClone(last.periodType);
  } else {
    // `lastChartSlab = {}`: its undefined fields give NaN and undefined
    fromPeriod = NaN;
    amountRangeFrom = NaN;
    periodType = undefined;
  }
  chart.chartSlabs.push({ periodType, fromPeriod, amountRangeFrom });
}

/** The incentives dialog of a chart slab (IncentiveCtrl): its context `m`. */
export function incentivesDialog(chart: InterestRateChart, chartSlab: ChartSlab, cancel: () => void): {
  data: InterestRateChart;
  chartSlab: ChartSlab;
  cancel: () => void;
  addNewRow: () => void;
  removeRow: (index: number) => void;
} {
  for (const incentive of chartSlab.incentives ?? []) {
    if (!incentive.attributeValueDesc) {
      incentive.attributeValueDesc = incentive.attributeValue;
    }
  }
  return {
    data: chart,
    chartSlab,
    cancel,
    addNewRow: () => chartSlab.incentives!.push({ entityType: '2', attributeName: '', conditionType: '', attributeValue: '', incentiveType: '', amount: '' }),
    removeRow: (index) => chartSlab.incentives!.splice(index, 1),
  };
}

/** The review step: the form plus the names of the chosen product and options. */
export interface ApplicationReview {
  productName?: unknown;
  fieldOfficerName?: unknown;
  interestCompoundingPeriodTypeValue?: unknown;
  interestPostingPeriodTypeValue?: unknown;
  interestCalculationTypeValue?: unknown;
  interestCalculationDaysInYearTypeValue?: unknown;
  lockinPeriodFrequencyTypeValue?: unknown;
}
