import { Injectable, inject } from '@angular/core';
import { CommandResult, QuietObservable } from '../../../core/api-url';
import { ApiHttp } from '../../../core/resource-http';

/**
 * Data table rows are user-defined: their columns and values are only known at run time, so row values stay
 * loosely typed (`DatatableValue`).
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type DatatableValue = any;

export interface ColumnValue {
  id: number;
  value: string;
}

/** A column of a data table definition (`GET /datatables/:name`). */
export interface ColumnHeaderData {
  columnName: string;
  columnType?: string;
  columnLength?: number;
  columnDisplayType: string;
  isColumnNullable?: boolean;
  isColumnPrimaryKey?: boolean;
  columnCode?: string;
  columnValues?: ColumnValue[];
  /** Screen state: the code name split out of `<code>_cd_<name>`, the original column name. */
  code?: string;
  originalName?: string;
}

export interface Datatable {
  applicationTableName: string;
  registeredTableName: string;
  entitySubType?: string;
  columnHeaderData: ColumnHeaderData[];
}

/** A column of a generic result set (`?genericResultSet=true`), with the value the screen shows. */
export interface ResultColumn extends ColumnHeaderData {
  value?: DatatableValue;
}

export interface GenericResultSet {
  columnHeaders: ResultColumn[];
  data: { row: DatatableValue[] }[];
}

/** `POST/PUT/DELETE` answers of data table entries (the owning entity's id). */
export type EntryResult = CommandResult;

/** A new or changed data table column (create/edit data table bodies). */
export interface ColumnForm {
  name?: string;
  type?: string;
  mandatory?: boolean;
  length?: number;
  code?: string;
  originalName?: string;
  newName?: string;
  newCode?: string;
}

export interface DatatableForm {
  datatableName?: string;
  apptableName?: string;
  entitySubType?: string;
  multiRow?: boolean;
  columns?: ColumnForm[];
  addColumns?: ColumnForm[];
  changeColumns?: ColumnForm[];
  dropColumns?: { name: string }[];
}

/** The path of one data table entry request: `/datatables/:name/:entityId/:resourceId?genericResultSet=true`. */
export interface EntryRef {
  datatablename: string | undefined;
  entityId: string | undefined;
  resourceId?: string;
}

/** `/datatables/…` (legacy `DataTablesResource`). */
@Injectable({ providedIn: 'root' })
export class DatatablesApi {
  private readonly http = inject(ApiHttp);

  list(): QuietObservable<Datatable[]> {
    return this.http.get<Datatable[]>(['datatables']);
  }

  get(name: string | undefined): QuietObservable<Datatable> {
    return this.http.get<Datatable>(['datatables', name]);
  }

  create(body: DatatableForm): QuietObservable<CommandResult> {
    return this.http.post<CommandResult>(['datatables'], body);
  }

  update(name: string | undefined, body: DatatableForm): QuietObservable<CommandResult> {
    return this.http.put<CommandResult>(['datatables', name], body);
  }

  delete(name: string | undefined): QuietObservable<CommandResult> {
    return this.http.delete<CommandResult>(['datatables', name]);
  }

  entries(ref: EntryRef): QuietObservable<GenericResultSet> {
    return this.http.get<GenericResultSet>(this.entryPath(ref), { genericResultSet: 'true' });
  }

  createEntry(ref: EntryRef, body: Record<string, DatatableValue>): QuietObservable<EntryResult> {
    return this.http.post<EntryResult>(this.entryPath(ref), body, { genericResultSet: 'true' });
  }

  updateEntry(ref: EntryRef, body: Record<string, DatatableValue>): QuietObservable<EntryResult> {
    return this.http.put<EntryResult>(this.entryPath(ref), body, { genericResultSet: 'true' });
  }

  deleteEntry(ref: EntryRef): QuietObservable<EntryResult> {
    return this.http.delete<EntryResult>(this.entryPath(ref), { genericResultSet: 'true' });
  }

  private entryPath(ref: EntryRef): (string | undefined)[] {
    return ['datatables', ref.datatablename, ref.entityId, ref.resourceId];
  }
}
