import { DatatableValue, EntryResult, ResultColumn } from './datatables.api';

/** Columns that link a row to its entity; the entry screens hide them. */
export const ENTITY_ID_COLUMNS = ['client_id', 'office_id', 'group_id', 'center_id', 'loan_id', 'savings_account_id'];

/** Time format of DATETIME columns (the legacy `tf`). */
export const TIME_FORMAT = 'HH:mm';

/** `fieldType(type)`: the input kind of a column display type. */
export function fieldType(type: string | undefined): string {
  if (!type) {
    return '';
  }
  if (type == 'CODELOOKUP' || type == 'CODEVALUE') {
    return 'SELECT';
  }
  if (type == 'DATE' || type == 'DATETIME' || type == 'BOOLEAN') {
    return type;
  }
  return 'TEXT';
}

/** The `dateFormat` sent with an entry: the user's format, plus the time format when a DATETIME column exists. */
export function dateTimeFormat(columns: ResultColumn[], df: string): string {
  return columns.some((c) => c.columnDisplayType == 'DATETIME') ? df + ' ' + TIME_FORMAT : df;
}

/**
 * Drops the leading `id` column and the entity-id column, like the legacy controllers. Returns true when the entity
 * column was `center_id` (the entry belongs to a center).
 */
export function dropKeyColumns(columns: ResultColumn[]): boolean | undefined {
  if (columns[0]?.columnName == 'id') {
    columns.splice(0, 1);
  }
  const colName = columns[0]?.columnName;
  if (ENTITY_ID_COLUMNS.includes(colName)) {
    columns.splice(0, 1);
    return colName == 'center_id';
  }
  return undefined;
}

/**
 * Fills the request body like the legacy submit: `locale`, `dateFormat`, an empty string for every untouched column,
 * and DATE/DATETIME columns formatted from the date pickers (`formDat`).
 */
export function prepareEntryBody(
  formData: Record<string, DatatableValue>,
  formDat: Record<string, DatatableValue>,
  columns: ResultColumn[],
  prefs: { dateFormat: string; localeCode: string },
  date: (value: unknown, format: string) => string,
): void {
  formData['locale'] = prefs.localeCode;
  formData['dateFormat'] = dateTimeFormat(columns, prefs.dateFormat);
  for (const col of columns) {
    if (!Object.keys(formData).includes(col.columnName)) {
      formData[col.columnName] = '';
    }
    if (col.columnDisplayType == 'DATE') {
      formData[col.columnName] = date(formDat[col.columnName], formData['dateFormat']);
    } else if (col.columnDisplayType == 'DATETIME') {
      formData[col.columnName] = date(formDat[col.columnName].date, prefs.dateFormat) + ' ' + date(formDat[col.columnName].time, TIME_FORMAT);
    }
  }
}

/** The screen of the entity an entry belongs to, after saving or deleting it. */
export function entryDestination(data: EntryResult, isCenter: boolean | undefined): string {
  if (data.loanId) {
    return '/viewloanaccount/' + data.loanId;
  }
  if (data.savingsId) {
    return '/viewsavingaccount/' + data.savingsId;
  }
  if (data.clientId) {
    return '/viewclient/' + data.clientId;
  }
  if (data.groupId) {
    return isCenter ? '/viewcenter/' + data.groupId : '/viewgroup/' + data.groupId;
  }
  if (data.officeId) {
    return '/viewoffice/' + data.officeId;
  }
  return '';
}
