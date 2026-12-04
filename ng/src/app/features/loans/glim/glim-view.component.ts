import { ChangeDetectionStrategy, Component, Input, OnInit, inject } from '@angular/core';
import { LoansApi } from '../loans.api';
import type { DynamicJson } from '../loans.models';
import { FineractDate, GlimChildLoan, GlimGroupAccount, LoanAccount, LoanButtons } from '../loans.models';
import { LOANS_IMPORTS } from '../loans-imports';
import { NavigationService } from '../../../core/navigation.service';

/** Route `#/viewglimaccount/:groupId/:id/:glimId` (S6-R007). Port of viewglimaccount.html + ViewGLIMAccountController.js. */
@Component({
  selector: 'mifos-glim-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './glim-view.component.html',
})
export class GlimViewComponent implements OnInit {
  protected readonly api = inject(LoansApi);
  protected readonly nav = inject(NavigationService);
  @Input() groupId?: string;
  /** Parent loan account number. */
  @Input() id?: string;
  @Input() glimId?: string;
  groupGLIMAccounts: DynamicJson = {};
  productName = '';
  buttons: LoanButtons = {};
  glimAccounts: DynamicJson;
  group: DynamicJson;
  submittedOnDate: FineractDate | undefined;
  value: string | undefined;
  loandetails: LoanAccount | undefined;
  private parentglimid: number | undefined = 0;

  ngOnInit(): void {
    this.api.glimChildren({ glimId: this.glimId }).subscribe((data) => {
      this.glimAccounts = data;
      // the legacy loop then pushes to an undefined `approvalArray` and stops with a TypeError; nothing else is shown
    });
    this.api.groupGlimAccounts({ groupId: this.groupId, parentLoanAccountNo: this.id }).subscribe((data) => {
      this.groupGLIMAccounts = data[0];
      const child = data[0].childGLIMAccounts![0];
      this.productName = child.productName as string;
      this.parentglimid = child.id;
      this.submittedOnDate = child.timeline?.submittedOnDate;
      this.value = child.status?.value;
      if (this.groupGLIMAccounts.loanStatus === 'SUBMITTED_AND_PENDING_APPROVAL') {
        this.buttons = {
          singlebuttons: [
            { name: 'button.approve', icon: 'fa fa-check', taskPermissionName: 'APPROVE_LOAN' },
            { name: 'button.reject', icon: 'fa fa-times', taskPermissionName: 'REJECT_LOAN' },
          ],
        };
      }
      if (data[0].loanStatus === 'APPROVED') {
        this.buttons = {
          singlebuttons: [
            { name: 'button.disburse', icon: 'fa fa-flag', taskPermissionName: 'DISBURSE_LOAN' },
            { name: 'button.undoapproval', icon: 'fa fa-undo', taskPermissionName: 'APPROVALUNDO_LOAN' },
          ],
        };
      }
      if (data[0].loanStatus === 'ACTIVE') {
        this.buttons = {
          singlebuttons: [
            { name: 'button.makerepayment', icon: 'fa fa-dollar', taskPermissionName: 'REPAYMENT_LOAN' },
            { name: 'button.undodisbursal', icon: 'fa fa-undo', taskPermissionName: 'DISBURSALUNDO_LOAN' },
          ],
        };
      }
    });
    this.api.group<Record<string, unknown>>({ groupId: this.groupId, associations: 'all' }).subscribe((data) => (this.group = data));
  }

  routeToLoan(id: number | string): void {
    this.nav.navigate('/viewloanaccount/' + id);
  }

  clickEvent(eventName: string | undefined, accountId: number | string | undefined): void {
    eventName = eventName || '';
    const glim = (action: string) => this.nav.navigate('/glimloanaccount/' + this.id + '/' + action + '/' + accountId + '/' + this.groupId);
    switch (eventName) {
      case 'addloancharge':
        this.nav.navigate('/addloancharge/' + accountId);
        return;
      case 'addcollateral':
        this.nav.navigate('/addcollateral/' + accountId);
        return;
      case 'assignloanofficer':
        this.nav.navigate('/assignloanofficer/' + accountId);
        return;
      case 'modifyapplication':
        this.nav.navigate('/editloanaccount/' + this.parentglimid);
        return;
      case 'approve':
        glim('glimApprove');
        return;
      case 'reject':
        glim('reject');
        return;
      case 'withdrawnbyclient':
        this.nav.navigate('/loanaccount/' + accountId + '/withdrawnByApplicant');
        return;
      case 'delete':
        this.api.loanAccountDelete({ loanId: accountId }, {}).subscribe((data) => {
          let destination = '/viewgroup/' + data.groupId;
          if (data.clientId) destination = '/viewclient/' + data.clientId;
          this.nav.navigate(destination);
        });
        return;
      case 'undoapproval':
        glim('undoapproval');
        return;
      case 'disburse':
        glim('glimDisburse');
        return;
      case 'undodisbursal':
        glim('undodisbursal');
        return;
      case 'makerepayment':
        glim('glimrepayment');
        return;
      case 'transferFunds':
        if (this.loandetails?.clientId) this.nav.navigate('/accounttransfers/fromloans/' + accountId);
        return;
      case 'foreclosure':
        this.nav.navigate('/loanforeclosure/' + accountId);
        return;
      default: {
        const simple: Record<string, string> = {
          disbursetosavings: '/loanaccount/' + accountId + '/disbursetosavings',
          prepayment: '/loanaccount/' + accountId + '/prepayloan',
          waiveinterest: '/loanaccount/' + accountId + '/waiveinterest',
          writeoff: '/loanaccount/' + accountId + '/writeoff',
          recoverypayment: '/loanaccount/' + accountId + '/recoverypayment',
          'close-rescheduled': '/loanaccount/' + accountId + '/close-rescheduled',
          close: '/loanaccount/' + accountId + '/close',
          createguarantor: '/guarantor/' + accountId,
          listguarantor: '/listguarantors/' + accountId,
          recoverguarantee: '/loanaccount/' + accountId + '/recoverguarantee',
          unassignloanofficer: '/loanaccount/' + accountId + '/unassignloanofficer',
          loanscreenreport: '/loanscreenreport/' + accountId,
          reschedule: '/loans/' + accountId + '/reschedule',
          adjustrepaymentschedule: '/adjustrepaymentschedule/' + accountId,
        };
        if (simple[eventName]) this.nav.navigate(simple[eventName]);
      }
    }
  }
}
