import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Id, Params, SavingsHttp, bodyDefaults } from './savings-shared';

/**
 * Typed HTTP services of the savings module. Each method sends exactly the request of the legacy `ResourceFactory`
 * resource named in its comment (ResourceFactoryProvider.js): same URL template, `@field` defaults read from the body,
 * action parameters, method and body. Response types are given by the caller (`api.get<SavingsAccount>(...)`).
 */

// ----- savingsaccounts -----------------------------------------------------------------------------------------------

const SAVINGS = '/savingsaccounts/:accountId/:resourceType/:chargeId';
const SAVINGS_DEFAULTS = ['accountId', 'resourceType', 'chargeId'];

@Injectable({ providedIn: 'root' })
export class SavingsApi {
  private readonly h = inject(SavingsHttp);

  /** savingsResource.get */
  get<T>(params: Params): Observable<T> {
    return this.h.get<T>(SAVINGS, params);
  }

  /** savingsResource.getAllNotes / save / update / delete */
  save<T = SavingsCommandResult>(params: Params, body: unknown = {}): Observable<T> {
    return this.h.post<T>(SAVINGS, bodyDefaults(SAVINGS_DEFAULTS, body, params), body);
  }

  update<T = SavingsCommandResult>(params: Params, body: unknown = {}): Observable<T> {
    return this.h.put<T>(SAVINGS, bodyDefaults(SAVINGS_DEFAULTS, body, params), body);
  }

  delete<T = SavingsCommandResult>(params: Params, body: unknown = {}): Observable<T> {
    return this.h.delete<T>(SAVINGS, bodyDefaults(SAVINGS_DEFAULTS, body, params));
  }

  /** savingsTemplateResource.get */
  template<T>(params: Params): Observable<T> {
    return this.h.get<T>('/savingsaccounts/template', params);
  }

  /** savingsTrxnsTemplateResource.get */
  transactionTemplate<T>(params: Params): Observable<T> {
    return this.h.get<T>('/savingsaccounts/:savingsId/transactions/template', params);
  }

  /** savingsTrxnsResource.get */
  transaction<T>(params: Params): Observable<T> {
    return this.h.get<T>('/savingsaccounts/:savingsId/transactions/:transactionId', params);
  }

  /** savingsTrxnsResource.save */
  saveTransaction<T = SavingsCommandResult>(params: Params, body: unknown): Observable<T> {
    return this.h.post<T>('/savingsaccounts/:savingsId/transactions/:transactionId', bodyDefaults(['savingsId', 'transactionId'], body, params), body);
  }

  /** savingsChargeResource.get */
  chargeTemplate<T>(params: Params): Observable<T> {
    return this.h.get<T>('/savingsaccounts/:accountId/charges/:resourceType', params);
  }

  /** savingsChargeResource.save */
  addCharge<T = SavingsCommandResult>(params: Params, body: unknown): Observable<T> {
    return this.h.post<T>('/savingsaccounts/:accountId/charges/:resourceType', bodyDefaults(['accountId', 'resourceType'], body, params), body);
  }

  /** savingsAccountBlockResource.save (action param `command=block`, overridden by an explicit command) */
  block<T = SavingsCommandResult>(params: Params, body: unknown): Observable<T> {
    return this.h.post<T>('/savingsaccounts/:savingsId', bodyDefaults(['savingsId'], body, { command: 'block', ...params }), body);
  }

  /** savingsAccountTransactionBlockResource.save */
  transactionCommand<T = SavingsCommandResult>(params: Params, body: unknown): Observable<T> {
    return this.h.post<T>('/savingsaccounts/:savingsId/transactions', bodyDefaults(['savingsId', 'command'], body, params), body);
  }

  /** savingsAccountReleaseTransactionResource.post */
  releaseAmount<T = SavingsCommandResult>(savingsId: Id, transactionId: Id): Observable<T> {
    return this.h.post<T>('/savingsaccounts/:savingsId/transactions/:transactionId', { savingsId, transactionId, command: 'releaseAmount' }, {});
  }

  /** savingsOnHoldTrxnsResource.get */
  onHoldTransactions<T>(params: Params): Observable<T> {
    return this.h.get<T>('/savingsaccounts/:savingsId/onholdtransactions', params);
  }

  /** gsimResource.save */
  createGsim<T = SavingsCommandResult>(body: unknown): Observable<T> {
    return this.h.post<T>('/savingsaccounts/gsim/:parentAccountId', bodyDefaults(['parentAccountId'], body, {}), body);
  }

  /** gsimResource.update */
  updateGsim<T = SavingsCommandResult>(params: Params, body: unknown): Observable<T> {
    return this.h.put<T>('/savingsaccounts/gsim/:parentAccountId', bodyDefaults(['parentAccountId'], body, params), body);
  }

  /** gsimCommandsResource.save */
  gsimCommand<T = SavingsCommandResult>(params: Params, body: unknown): Observable<T> {
    return this.h.post<T>('/savingsaccounts/gsimcommands/:parentAccountId', bodyDefaults(['parentAccountId', 'command'], body, params), body);
  }
}

// ----- fixed / recurring deposits --------------------------------------------------------------------------------------

export type DepositKind = 'fixeddepositaccounts' | 'recurringdepositaccounts';

/** fixedDepositAccount* / recurringDepositAccount* resources (same shapes, different base path). */
@Injectable({ providedIn: 'root' })
export class DepositApi {
  private readonly h = inject(SavingsHttp);

  private account(kind: DepositKind): string {
    return '/' + kind + '/:accountId/:resourceType';
  }

  /** <kind>AccountResource.get */
  get<T>(kind: DepositKind, params: Params): Observable<T> {
    return this.h.get<T>(this.account(kind), params);
  }

  /** <kind>AccountResource.save */
  save<T = SavingsCommandResult>(kind: DepositKind, params: Params, body: unknown = {}): Observable<T> {
    return this.h.post<T>(this.account(kind), bodyDefaults(['accountId', 'resourceType'], body, params), body);
  }

  /** <kind>AccountResource.update */
  update<T = SavingsCommandResult>(kind: DepositKind, params: Params, body: unknown): Observable<T> {
    return this.h.put<T>(this.account(kind), bodyDefaults(['accountId', 'resourceType'], body, params), body);
  }

  /** <kind>AccountResource.delete */
  delete<T = SavingsCommandResult>(kind: DepositKind, params: Params, body: unknown = {}): Observable<T> {
    return this.h.delete<T>(this.account(kind), bodyDefaults(['accountId', 'resourceType'], body, params));
  }

  /** <kind>AccountTemplateResource.get */
  template<T>(kind: DepositKind, params: Params): Observable<T> {
    return this.h.get<T>('/' + kind + '/template', params);
  }

  /** <kind>TrxnsTemplateResource.get */
  transactionTemplate<T>(kind: DepositKind, params: Params): Observable<T> {
    return this.h.get<T>('/' + kind + '/:savingsId/transactions/template', params);
  }

  /** <kind>TrxnsResource.get */
  transaction<T>(kind: DepositKind, params: Params): Observable<T> {
    return this.h.get<T>('/' + kind + '/:savingsId/transactions/:transactionId', params);
  }

  /** <kind>TrxnsResource.save */
  saveTransaction<T = SavingsCommandResult>(kind: DepositKind, params: Params, body: unknown): Observable<T> {
    return this.h.post<T>('/' + kind + '/:savingsId/transactions/:transactionId', bodyDefaults(['savingsId', 'transactionId'], body, params), body);
  }
}

// ----- shares --------------------------------------------------------------------------------------------------------

@Injectable({ providedIn: 'root' })
export class SharesApi {
  private readonly h = inject(SavingsHttp);
  private readonly url = '/accounts/share/:shareAccountId';

  /** sharesAccount.get */
  get<T>(params: Params): Observable<T> {
    return this.h.get<T>(this.url, params);
  }

  /** sharesAccount.save */
  save<T = SavingsCommandResult>(params: Params, body: unknown): Observable<T> {
    return this.h.post<T>(this.url, bodyDefaults(['shareAccountId'], body, params), body);
  }

  /** sharesAccount.put */
  put<T = SavingsCommandResult>(params: Params, body: unknown): Observable<T> {
    return this.h.put<T>(this.url, bodyDefaults(['shareAccountId'], body, params), body);
  }

  /** shareAccountTemplateResource.get */
  template<T>(params: Params): Observable<T> {
    return this.h.get<T>('/accounts/share/template', params);
  }
}

// ----- standing instructions, account transfers ------------------------------------------------------------------------

@Injectable({ providedIn: 'root' })
export class TransfersApi {
  private readonly h = inject(SavingsHttp);
  private readonly si = '/standinginstructions/:standingInstructionId';

  /** standingInstructionTemplateResource.get */
  standingInstructionTemplate<T>(params: Params): Observable<T> {
    return this.h.get<T>('/standinginstructions/template', params);
  }

  /** standingInstructionResource.get / search / getTransactions / withTemplate (the action adds `associations`) */
  standingInstruction<T>(params: Params): Observable<T> {
    return this.h.get<T>(this.si, params);
  }

  /** standingInstructionResource.save */
  createStandingInstruction<T = SavingsCommandResult>(body: unknown): Observable<T> {
    return this.h.post<T>(this.si, bodyDefaults(['standingInstructionId'], body, {}), body);
  }

  /** standingInstructionResource.update (`command=update`) */
  updateStandingInstruction<T = SavingsCommandResult>(standingInstructionId: Id, body: unknown): Observable<T> {
    return this.h.put<T>(this.si, { command: 'update', standingInstructionId }, body);
  }

  /** standingInstructionResource.cancel (`command=delete`, PUT with an empty body) */
  cancelStandingInstruction<T = SavingsCommandResult>(standingInstructionId: Id): Observable<T> {
    return this.h.put<T>(this.si, { command: 'delete', standingInstructionId }, {});
  }

  /** standingInstructionHistoryResource.get */
  history<T>(params: Params): Observable<T> {
    return this.h.get<T>('/standinginstructionrunhistory', params);
  }

  /** accountTransfersTemplateResource.get */
  transferTemplate<T>(params: Params): Observable<T> {
    return this.h.get<T>('/accounttransfers/template', params);
  }

  /** accountTransferResource.get */
  transfer<T>(transferId: Id): Observable<T> {
    return this.h.get<T>('/accounttransfers/:transferId', { transferId });
  }

  /** accountTransferResource.save */
  createTransfer<T = SavingsCommandResult>(body: unknown): Observable<T> {
    return this.h.post<T>('/accounttransfers/:transferId', bodyDefaults(['transferId'], body, {}), body);
  }
}

// ----- charges, codes, groups, datatables -------------------------------------------------------------------------------

@Injectable({ providedIn: 'root' })
export class LookupApi {
  private readonly h = inject(SavingsHttp);

  /** chargeResource.get `{chargeId, template: 'true'}` */
  chargeTemplate<T>(chargeId: Id): Observable<T> {
    return this.h.get<T>('/charges/:chargeId', { chargeId, template: 'true' });
  }

  /** codeValueResource.getAllCodeValues */
  codeValues<T>(codeId: Id): Observable<T> {
    return this.h.get<T>('/codes/:codeId/codevalues/:codevalueId', { codeId });
  }

  /** groupResource.get */
  group<T>(groupId: Id, params: Params = {}): Observable<T> {
    return this.h.get<T>('/groups/:groupId/:anotherresource', { groupId, ...params });
  }

  /** groupClients.get */
  groupWithAssociations<T>(groupId: Id, associations: string): Observable<T> {
    return this.h.get<T>('/groups/:groupId', { groupId, associations });
  }

  /** groupGSIMAccountResource.get */
  gsimAccounts<T>(params: Params): Observable<T> {
    return this.h.get<T>('/groups/:groupId/gsimaccounts', params);
  }

  /** DataTablesResource.getAllDataTables */
  dataTables<T>(apptable: string): Observable<T> {
    return this.h.get<T>('/datatables/:datatablename/:entityId/:resourceId', { apptable });
  }

  /** DataTablesResource.getTableDetails */
  dataTable<T>(params: Params): Observable<T> {
    return this.h.get<T>('/datatables/:datatablename/:entityId/:resourceId', params);
  }

  /** DataTablesResource.delete */
  deleteDataTableEntry<T = SavingsCommandResult>(params: Params): Observable<T> {
    return this.h.delete<T>('/datatables/:datatablename/:entityId/:resourceId', params);
  }

  /** entityDatatableChecksResource.getAll */
  entityDatatableChecks<T>(params: Params): Observable<T> {
    return this.h.get<T>('/entityDatatableChecks/:entityDatatableCheckId/:additionalParam', params);
  }
}

/** The common Fineract command response. */
export interface SavingsCommandResult {
  resourceId?: number;
  savingsId?: number;
  clientId?: number;
  groupId?: number;
  officeId?: number;
  subResourceId?: number;
  changes?: Record<string, unknown>;
}
