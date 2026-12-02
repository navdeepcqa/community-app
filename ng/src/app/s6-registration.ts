import { MigratedRoute, routeTemplate } from './features/organization/s2-routes';
import { S6_SCREENS } from './features/loans/screens';
import { SCREENS } from './lazy-route.component';

/**
 * Hybrid wiring for slice S6 (Loans, spec §10 S6, Appendix A S6-R001..R037). Same mechanism as S2–S4: the legacy ngRoute
 * router keeps owning the URL; each route is re-pointed at the lazy `<mifos-route>` host, and every screen input is fed
 * from the route parameter of the same name (query string included, as in `$routeParams`).
 */
export const S6_ROUTES: MigratedRoute[] = [
  { id: 'S6-R001', path: '/newclientloanaccount/:clientId', screen: 'loan-create', inputs: { clientId: 'clientId', groupId: 'groupId' } },
  { id: 'S6-R002', path: '/newgrouploanaccount/:groupId', screen: 'loan-create', inputs: { clientId: 'clientId', groupId: 'groupId' } },
  { id: 'S6-R003', path: '/newindividualjlgloanaccount/:groupId/:clientId', screen: 'loan-create', inputs: { clientId: 'clientId', groupId: 'groupId' } },
  { id: 'S6-R004', path: '/newjlgloanaccount/:groupId', screen: 'loan-jlg-create', inputs: { groupId: 'groupId' } },
  { id: 'S6-R005', path: '/newglimaccount/:groupId', screen: 'loan-glim-create', inputs: { groupId: 'groupId', clientId: 'clientId' } },
  { id: 'S6-R006', path: '/viewloanaccount/:id', screen: 'loan-view', inputs: { id: 'id' } },
  { id: 'S6-R007', path: '/viewglimaccount/:groupId/:id/:glimId', screen: 'loan-glim-view', inputs: { groupId: 'groupId', id: 'id', glimId: 'glimId' } },
  { id: 'S6-R008', path: '/adjustrepaymentschedule/:accountId', screen: 'loan-adjust-schedule', inputs: { accountId: 'accountId' } },
  { id: 'S6-R009', path: '/loanaccount/:id/:action', screen: 'loan-actions', inputs: { id: 'id', action: 'action', chargeId: 'chargeId', disbursementId: 'disbursementId', transactionId: 'transactionId' } },
  { id: 'S6-R010', path: '/glimloanaccount/:id/:action/:glimId/:groupId', screen: 'loan-glim-actions', inputs: { id: 'id', action: 'action', glimId: 'glimId', groupId: 'groupId', chargeId: 'chargeId', disbursementId: 'disbursementId', transactionId: 'transactionId' } },
  { id: 'S6-R011', path: '/loanaccountcharge/:id/:action/:chargeId', screen: 'loan-actions', inputs: { id: 'id', action: 'action', chargeId: 'chargeId', disbursementId: 'disbursementId', transactionId: 'transactionId' } },
  { id: 'S6-R012', path: '/loandisbursedetail/:id/:action/:disbursementId', screen: 'loan-actions', inputs: { id: 'id', action: 'action', chargeId: 'chargeId', disbursementId: 'disbursementId', transactionId: 'transactionId' } },
  { id: 'S6-R013', path: '/loandisbursedetail/:id/:action', screen: 'loan-actions', inputs: { id: 'id', action: 'action', chargeId: 'chargeId', disbursementId: 'disbursementId', transactionId: 'transactionId' } },
  { id: 'S6-R014', path: '/editloanaccount/:id', screen: 'loan-edit', inputs: { id: 'id' } },
  { id: 'S6-R015', path: '/loanscreenreport/:loanId', screen: 'loan-screen-report', inputs: { loanId: 'loanId' } },
  { id: 'S6-R016', path: '/addloancharge/:id', screen: 'loan-charge-add', inputs: { id: 'id' } },
  { id: 'S6-R017', path: '/addcollateral/:id', screen: 'loan-collateral-add', inputs: { id: 'id' } },
  { id: 'S6-R018', path: '/loan/:loanId/editcollateral/:id', screen: 'loan-collateral-edit', inputs: { loanId: 'loanId', id: 'id' } },
  { id: 'S6-R019', path: '/loan/:id/viewcollateral/:collateralId', screen: 'loan-collateral-view', inputs: { id: 'id', collateralId: 'collateralId' } },
  { id: 'S6-R020', path: '/loan/:loanId/viewcharge/:id', screen: 'loan-charge-view', inputs: { loanId: 'loanId', id: 'id', loanstatus: 'loanstatus' } },
  { id: 'S6-R021', path: '/loan/:loanId/editcharge/:id', screen: 'loan-charge-edit', inputs: { loanId: 'loanId', id: 'id' } },
  { id: 'S6-R022', path: '/assignloanofficer/:id', screen: 'loan-assign-officer', inputs: { id: 'id' } },
  { id: 'S6-R023', path: '/addloandocument/:loanId', screen: 'loan-document', inputs: { loanId: 'loanId' } },
  { id: 'S6-R024', path: '/viewloantrxn/:accountId/trxnId/:id', screen: 'loan-transaction-view', inputs: { accountId: 'accountId', id: 'id' } },
  { id: 'S6-R025', path: '/guarantor/:id', screen: 'loan-guarantor-add', inputs: { id: 'id' } },
  { id: 'S6-R026', path: '/listguarantors/:id', screen: 'loan-guarantor-list', inputs: { id: 'id' } },
  { id: 'S6-R027', path: '/editguarantor/:id/:loanId', screen: 'loan-guarantor-edit', inputs: { id: 'id', loanId: 'loanId' } },
  { id: 'S6-R028', path: '/loans/:loanId/reschedule/', screen: 'loan-reschedule-create', inputs: { loanId: 'loanId' } },
  { id: 'S6-R029', path: '/loans/:loanId/viewreschedulerequest/:requestId', screen: 'loan-reschedule-view', inputs: { loanId: 'loanId', requestId: 'requestId' } },
  { id: 'S6-R030', path: '/loans/:loanId/approvereschedulerequest/:requestId', screen: 'loan-reschedule-approve', inputs: { loanId: 'loanId', requestId: 'requestId' } },
  { id: 'S6-R031', path: '/loans/:loanId/rejectreschedulerequest/:requestId', screen: 'loan-reschedule-reject', inputs: { loanId: 'loanId', requestId: 'requestId' } },
  { id: 'S6-R032', path: '/loans/:loanId/previewloanrepaymentschedule/:requestId', screen: 'loan-reschedule-preview', inputs: { loanId: 'loanId', requestId: 'requestId' } },
  { id: 'S6-R033', path: '/loanforeclosure/:id', screen: 'loan-foreclosure', inputs: { id: 'id' } },
  { id: 'S6-R034', path: '/creditBureauSummary/:id/:productId', screen: 'loan-cb-summary', inputs: { id: 'id', productId: 'productId' } },
  { id: 'S6-R035', path: '/creditreport/thitsaworkCreditbureau/:cbId', screen: 'loan-cr-fetch', inputs: { lpId: 'lpId', cbId: 'cbId', productId: 'productId', id: 'id' } },
  { id: 'S6-R036', path: '/creditreport/thitsaworkCreditbureau/:lpId/:cbId', screen: 'loan-cr-fetch', inputs: { lpId: 'lpId', cbId: 'cbId', productId: 'productId', id: 'id' } },
  { id: 'S6-R037', path: '/creditreport/thitsaworkUploadCreditbureau/:clientId/:cbId', screen: 'loan-cr-upload', inputs: { clientId: 'clientId', cbId: 'cbId' } },
];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function registerS6(angularjs: any, moduleName: string): void {
  Object.assign(SCREENS, S6_SCREENS);
  angularjs.module(moduleName).config([
    '$routeProvider',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ($routeProvider: any) => {
      for (const route of S6_ROUTES) {
        $routeProvider.when(route.path, {
          template: routeTemplate(route),
          controller: [
            '$scope',
            '$routeParams',
            // A plain function: AngularJS instantiates route controllers with `new`.
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            function RouteParamsController(scope: any, params: any) {
              scope.routeParams = params;
            },
          ],
        });
      }
    },
  ]);
}
