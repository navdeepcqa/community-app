import { LoanAccount, LoanButtons } from '../loans.models';

/** Fields of the loan the action buttons depend on. */
export type LoanButtonSource = Pick<LoanAccount, 'status' | 'loanOfficerName' | 'isVariableInstallmentsAllowed'> & { canDisburse?: boolean };

/** Action buttons of the loan account page by status (ViewLoanDetailsController.js). */
export function loanButtons(data: LoanButtonSource, recalculateInterest: unknown): LoanButtons {
  let buttons!: LoanButtons;
  const status = data.status!.value;
  const officerButton = data.loanOfficerName ? 'button.changeloanofficer' : 'button.assignloanofficer';
  if (status == 'Submitted and pending approval') {
    buttons = {
      singlebuttons: [
        { name: 'button.addloancharge', icon: 'fa fa-plus', taskPermissionName: 'CREATE_LOANCHARGE' },
        { name: 'button.approve', icon: 'fa fa-check', taskPermissionName: 'APPROVE_LOAN' },
        { name: 'button.modifyapplication', icon: 'fa fa-pincel-square-o', taskPermissionName: 'UPDATE_LOAN' },
        { name: 'button.reject', icon: 'fa fa-times', taskPermissionName: 'REJECT_LOAN' },
      ],
      options: [
        { name: officerButton, taskPermissionName: 'UPDATELOANOFFICER_LOAN' },
        { name: 'button.withdrawnbyclient', taskPermissionName: 'WITHDRAW_LOAN' },
        { name: 'button.delete', taskPermissionName: 'DELETE_LOAN' },
        { name: 'button.addcollateral', taskPermissionName: 'CREATE_COLLATERAL' },
        { name: 'button.listguarantor', taskPermissionName: 'READ_GUARANTOR' },
        { name: 'button.createguarantor', taskPermissionName: 'CREATE_GUARANTOR' },
        { name: 'button.loanscreenreport', taskPermissionName: 'READ_LOAN' },
      ],
    };
    if (data.isVariableInstallmentsAllowed) {
      buttons.options!.push({ name: 'button.adjustrepaymentschedule', taskPermissionName: 'ADJUST_REPAYMENT_SCHEDULE' });
    }
  }
  if (status == 'Approved') {
    buttons = {
      singlebuttons: [
        { name: officerButton, icon: 'fa fa-user', taskPermissionName: 'UPDATELOANOFFICER_LOAN' },
        { name: 'button.disburse', icon: 'fa fa-flag', taskPermissionName: 'DISBURSE_LOAN' },
        { name: 'button.disbursetosavings', icon: 'fa fa-flag', taskPermissionName: 'DISBURSETOSAVINGS_LOAN' },
        { name: 'button.undoapproval', icon: 'fa fa-undo', taskPermissionName: 'APPROVALUNDO_LOAN' },
      ],
      options: [
        { name: 'button.addloancharge', taskPermissionName: 'CREATE_LOANCHARGE' },
        { name: 'button.listguarantor', taskPermissionName: 'READ_GUARANTOR' },
        { name: 'button.createguarantor', taskPermissionName: 'CREATE_GUARANTOR' },
        { name: 'button.loanscreenreport', taskPermissionName: 'READ_LOAN' },
      ],
    };
  }
  if (status == 'Active') {
    buttons = {
      singlebuttons: [
        { name: 'button.addloancharge', icon: 'fa fa-plus', taskPermissionName: 'CREATE_LOANCHARGE' },
        { name: 'button.foreclosure', icon: 'icon-dollar', taskPermissionName: 'FORECLOSURE_LOAN' },
        { name: 'button.makerepayment', icon: 'fa fa-dollar', taskPermissionName: 'REPAYMENT_LOAN' },
        { name: 'button.undodisbursal', icon: 'fa fa-undo', taskPermissionName: 'DISBURSALUNDO_LOAN' },
      ],
      options: [
        { name: 'button.waiveinterest', taskPermissionName: 'WAIVEINTERESTPORTION_LOAN' },
        { name: 'button.reschedule', taskPermissionName: 'CREATE_RESCHEDULELOAN' },
        { name: 'button.writeoff', taskPermissionName: 'WRITEOFF_LOAN' },
        { name: 'button.close-rescheduled', taskPermissionName: 'CLOSEASRESCHEDULED_LOAN' },
        { name: 'button.close', taskPermissionName: 'CLOSE_LOAN' },
        { name: 'button.loanscreenreport', taskPermissionName: 'READ_LOAN' },
        { name: 'button.listguarantor', taskPermissionName: 'READ_GUARANTOR' },
        { name: 'button.createguarantor', taskPermissionName: 'CREATE_GUARANTOR' },
        { name: 'button.recoverguarantee', taskPermissionName: 'RECOVERGUARANTEES_LOAN' },
      ],
    };
    if (data.canDisburse) {
      buttons.singlebuttons!.splice(1, 0, { name: 'button.disburse', icon: 'fa fa-flag', taskPermissionName: 'DISBURSE_LOAN' });
      buttons.singlebuttons!.splice(1, 0, { name: 'button.disbursetosavings', icon: 'fa fa-flag', taskPermissionName: 'DISBURSETOSAVINGS_LOAN' });
    }
    if (!data.loanOfficerName) {
      buttons.singlebuttons!.splice(1, 0, { name: 'button.assignloanofficer', icon: 'fa fa-user', taskPermissionName: 'UPDATELOANOFFICER_LOAN' });
    }
    if (recalculateInterest) {
      buttons.singlebuttons!.splice(1, 0, { name: 'button.prepayment', icon: 'fa fa-money', taskPermissionName: 'REPAYMENT_LOAN' });
    }
  }
  if (status == 'Overpaid') {
    buttons = { singlebuttons: [{ name: 'button.transferFunds', icon: 'fa fa-exchange', taskPermissionName: 'CREATE_ACCOUNTTRANSFER' }] };
  }
  if (status == 'Closed (written off)') {
    buttons = { singlebuttons: [{ name: 'button.recoverypayment', icon: 'fa fa-briefcase', taskPermissionName: 'RECOVERYPAYMENT_LOAN' }] };
  }
  return buttons;
}

/** `clickEvent(name, accountId)` → route (null = no navigation; `delete` and `transferFunds` are handled by the screen). */
export const LOAN_ACTION_ROUTES: Record<string, (id: number | string) => string> = {
  addloancharge: (id) => '/addloancharge/' + id,
  addcollateral: (id) => '/addcollateral/' + id,
  assignloanofficer: (id) => '/assignloanofficer/' + id,
  changeloanofficer: (id) => '/assignloanofficer/' + id,
  modifyapplication: (id) => '/editloanaccount/' + id,
  approve: (id) => '/loanaccount/' + id + '/approve',
  reject: (id) => '/loanaccount/' + id + '/reject',
  withdrawnbyclient: (id) => '/loanaccount/' + id + '/withdrawnByApplicant',
  undoapproval: (id) => '/loanaccount/' + id + '/undoapproval',
  disburse: (id) => '/loanaccount/' + id + '/disburse',
  disbursetosavings: (id) => '/loanaccount/' + id + '/disbursetosavings',
  undodisbursal: (id) => '/loanaccount/' + id + '/undodisbursal',
  makerepayment: (id) => '/loanaccount/' + id + '/repayment',
  prepayment: (id) => '/loanaccount/' + id + '/prepayloan',
  waiveinterest: (id) => '/loanaccount/' + id + '/waiveinterest',
  writeoff: (id) => '/loanaccount/' + id + '/writeoff',
  recoverypayment: (id) => '/loanaccount/' + id + '/recoverypayment',
  'close-rescheduled': (id) => '/loanaccount/' + id + '/close-rescheduled',
  close: (id) => '/loanaccount/' + id + '/close',
  createguarantor: (id) => '/guarantor/' + id,
  listguarantor: (id) => '/listguarantors/' + id,
  recoverguarantee: (id) => '/loanaccount/' + id + '/recoverguarantee',
  unassignloanofficer: (id) => '/loanaccount/' + id + '/unassignloanofficer',
  loanscreenreport: (id) => '/loanscreenreport/' + id,
  reschedule: (id) => '/loans/' + id + '/reschedule',
  adjustrepaymentschedule: (id) => '/adjustrepaymentschedule/' + id,
  foreclosure: (id) => '/loanforeclosure/' + id,
};
