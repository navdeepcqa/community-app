import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../../admin-system/legacy-screen';
import { LOANS_IMPORTS } from '../loans-imports';

/** Route `#/viewglimaccount/:groupId/:id/:glimId` (S6-R007). Port of viewglimaccount.html + ViewGLIMAccountController.js. */
@Component({
  selector: 'mifos-glim-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...LOANS_IMPORTS],
  templateUrl: './glim-view.component.html',
})
export class GlimViewComponent extends LegacyScreen implements OnInit {
  @Input() groupId?: string;
  /** Parent loan account number. */
  @Input() id?: string;
  @Input() glimId?: string;
  groupGLIMAccounts: Any = {};
  productName = '';
  buttons: Any = {};
  glimAccounts: Any;
  group: Any;
  submittedOnDate: Any;
  value: Any;
  loandetails: Any;
  private parentglimid: Any = 0;

  ngOnInit(): void {
    this.resourceFactory.glimLoanTemplate.get({ glimId: this.glimId }).subscribe((data: Any) => {
      this.glimAccounts = data;
      // the legacy loop then pushes to an undefined `approvalArray` and stops with a TypeError; nothing else is shown
    });
    this.resourceFactory.groupGLIMAccountResource.get({ groupId: this.groupId, parentLoanAccountNo: this.id }).subscribe((data: Any) => {
      this.groupGLIMAccounts = data[0];
      const child = data[0].childGLIMAccounts[0];
      this.productName = child.productName;
      this.parentglimid = child.id;
      this.submittedOnDate = child.timeline.submittedOnDate;
      this.value = child.status.value;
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
    this.resourceFactory.groupResource.get({ groupId: this.groupId, associations: 'all' }).subscribe((data: Any) => (this.group = data));
  }

  routeToLoan(id: Any): void {
    this.location.path('/viewloanaccount/' + id);
  }

  clickEvent(eventName: Any, accountId: Any): void {
    eventName = eventName || '';
    const glim = (action: string) => this.location.path('/glimloanaccount/' + this.id + '/' + action + '/' + accountId + '/' + this.groupId);
    switch (eventName) {
      case 'addloancharge':
        this.location.path('/addloancharge/' + accountId);
        return;
      case 'addcollateral':
        this.location.path('/addcollateral/' + accountId);
        return;
      case 'assignloanofficer':
        this.location.path('/assignloanofficer/' + accountId);
        return;
      case 'modifyapplication':
        this.location.path('/editloanaccount/' + this.parentglimid);
        return;
      case 'approve':
        glim('glimApprove');
        return;
      case 'reject':
        glim('reject');
        return;
      case 'withdrawnbyclient':
        this.location.path('/loanaccount/' + accountId + '/withdrawnByApplicant');
        return;
      case 'delete':
        this.resourceFactory.LoanAccountResource.delete({ loanId: accountId }, {}).subscribe((data: Any) => {
          let destination = '/viewgroup/' + data.groupId;
          if (data.clientId) destination = '/viewclient/' + data.clientId;
          this.location.path(destination);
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
        if (this.loandetails?.clientId) this.location.path('/accounttransfers/fromloans/' + accountId);
        return;
      case 'foreclosure':
        this.location.path('/loanforeclosure/' + accountId);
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
        if (simple[eventName]) this.location.path(simple[eventName]);
      }
    }
  }
}
