import { MigratedRoute, routeTemplate } from './features/organization/s2-routes';
import { S3_SCREENS } from './features/admin-system/screens';
import { SCREENS } from './lazy-route.component';

/**
 * Hybrid wiring for slice S3 (Admin & System, spec §10 S3, Appendix A S3-R001..R060). Same mechanism as S1/S2: the
 * legacy ngRoute router keeps owning the URL; each S3 route is re-pointed at the lazy `<mifos-route>` host, and the
 * route parameters (query parameters included, as in `$routeParams`) are mapped to the screen inputs of the same name.
 */
export const S3_ROUTES: MigratedRoute[] = [
  { id: 'S3-R006', path: '/organization', screen: 'org-hub' },
  { id: 'S3-R007', path: '/system', screen: 'system-hub' },
  { id: 'S3-R008', path: '/usersetting', screen: 'user-settings' },
  { id: 'S3-R005', path: '/admin/users', screen: 'admin-users' },
  { id: 'S3-R009', path: '/users/', screen: 'user-list' },
  { id: 'S3-R010', path: '/createuser/', screen: 'user-create' },
  { id: 'S3-R011', path: '/viewuser/:id', screen: 'user-view', inputs: { id: 'id' } },
  { id: 'S3-R012', path: '/edituser/:id', screen: 'user-edit', inputs: { id: 'id' } },
  { id: 'S3-R002', path: '/admin/roles', screen: 'role-list' },
  { id: 'S3-R003', path: '/admin/addrole', screen: 'role-create' },
  { id: 'S3-R001', path: '/admin/viewrole/:id', screen: 'role-view', inputs: { id: 'id' } },
  { id: 'S3-R004', path: '/admin/viewmctasks', screen: 'maker-checker-config' },
  { id: 'S3-R045', path: '/viewcheckerinbox/:id', screen: 'checker-inbox-view', inputs: { id: 'id' } },
  { id: 'S3-R046', path: '/viewMakerCheckerTask/:commandId', screen: 'maker-checker-task', inputs: { commandId: 'commandId' } },
  { id: 'S3-R047', path: '/checkeractionperformed', screen: 'checker-action-performed' },
  { id: 'S3-R026', path: '/codes', screen: 'code-list' },
  { id: 'S3-R021', path: '/addcode', screen: 'code-add' },
  { id: 'S3-R013', path: '/viewcode/:id', screen: 'code-view', inputs: { id: 'id' } },
  { id: 'S3-R027', path: '/editcode/:id', screen: 'code-edit', inputs: { id: 'id' } },
  { id: 'S3-R014', path: '/datatables', screen: 'datatable-list' },
  { id: 'S3-R015', path: '/viewdatatable/:tableName', screen: 'datatable-view', inputs: { tableName: 'tableName' } },
  { id: 'S3-R016', path: '/createdatatable', screen: 'datatable-create' },
  { id: 'S3-R017', path: '/editdatatable/:tableName', screen: 'datatable-edit', inputs: { tableName: 'tableName' } },
  { id: 'S3-R018', path: '/makedatatableentry/:tableName/:entityId', screen: 'datatable-entry-make', inputs: { tableName: 'tableName', entityId: 'entityId', fromEntity: 'fromEntity' } },
  { id: 'S3-R019', path: '/viewdatatableentry/:tableName/:entityId/:resourceId', screen: 'datatable-entry-view', inputs: { tableName: 'tableName', entityId: 'entityId', resourceId: 'resourceId', mode: 'mode' } },
  { id: 'S3-R020', path: '/viewsingledatatableentry/:tableName/:entityId', screen: 'datatable-entry-view', inputs: { tableName: 'tableName', entityId: 'entityId', resourceId: 'resourceId', mode: 'mode' } },
  { id: 'S3-R022', path: '/jobs', screen: 'job-list' },
  { id: 'S3-R023', path: '/viewschedulerjob/:id', screen: 'job-view', inputs: { id: 'id' } },
  { id: 'S3-R024', path: '/editschedulerjob/:id', screen: 'job-edit', inputs: { id: 'id' } },
  { id: 'S3-R025', path: '/viewhistory/:id', screen: 'job-history', inputs: { id: 'id' } },
  { id: 'S3-R028', path: '/hooks', screen: 'hook-list' },
  { id: 'S3-R029', path: '/viewhook/:id', screen: 'hook-view', inputs: { id: 'id' } },
  { id: 'S3-R030', path: '/addhook', screen: 'hook-create' },
  { id: 'S3-R031', path: '/edithook/:id', screen: 'hook-edit', inputs: { id: 'id' } },
  { id: 'S3-R032', path: '/entitytoentitymapping', screen: 'entity-mapping' },
  { id: 'S3-R033', path: '/reports', screen: 'report-list' },
  { id: 'S3-R034', path: '/system/viewreport/:id', screen: 'report-view', inputs: { id: 'id' } },
  { id: 'S3-R035', path: '/createreport', screen: 'report-create' },
  { id: 'S3-R036', path: '/editreport/:id', screen: 'report-edit', inputs: { id: 'id' } },
  { id: 'S3-R037', path: '/accountnumberpreferences', screen: 'anp-list' },
  { id: 'S3-R038', path: '/addaccountnumberpreferences', screen: 'anp-add' },
  { id: 'S3-R039', path: '/viewaccountnumberpreferences/:id', screen: 'anp-view', inputs: { id: 'id' } },
  { id: 'S3-R040', path: '/editaccountnumberpreferences/:id', screen: 'anp-edit', inputs: { id: 'id' } },
  { id: 'S3-R041', path: '/global', screen: 'global-config' },
  { id: 'S3-R042', path: '/configurations/:configId/editconfig', screen: 'global-config-edit', inputs: { configId: 'configId' } },
  { id: 'S3-R043', path: '/audit', screen: 'audit-list' },
  { id: 'S3-R044', path: '/viewaudit/:id', screen: 'audit-view', inputs: { id: 'id' } },
  { id: 'S3-R048', path: '/externalservices', screen: 'ext-services' },
  { id: 'S3-R049', path: '/externalservices/:externalServicesType', screen: 'ext-service-view', inputs: { externalServicesType: 'externalServicesType' } },
  { id: 'S3-R050', path: '/externalservices/:externalServicesType/editconfig', screen: 'ext-service-edit', inputs: { externalServicesType: 'externalServicesType' } },
  { id: 'S3-R051', path: '/twofactorconfig', screen: 'twofactor-view' },
  { id: 'S3-R052', path: '/twofactorconfig/edit/:configType', screen: 'twofactor-edit', inputs: { configType: 'configType' } },
  { id: 'S3-R053', path: '/address/:id', screen: 'address-form', inputs: { id: 'id' } },
  { id: 'S3-R054', path: '/editAddress/:addrType/:addrId/:clientId', screen: 'address-edit', inputs: { addrType: 'addrType', addrId: 'addrId', clientId: 'clientId' } },
  { id: 'S3-R055', path: '/externalservicesCB/CreditBureau', screen: 'cb-summary' },
  { id: 'S3-R056', path: '/externalservicesCB/CreditBureau/addcb', screen: 'cb-add' },
  { id: 'S3-R057', path: '/externalservicesCB/CreditBureau/configuration', screen: 'cb-config' },
  { id: 'S3-R058', path: '/externalservicesCB/CreditBureau/newconfiguration/', screen: 'cb-new-config', inputs: { creditbureauId: 'creditbureauId' } },
  { id: 'S3-R059', path: '/externalservicesCB/CreditBureau/editconfiguration/:creditbureauId', screen: 'cb-edit-config', inputs: { creditbureauId: 'creditbureauId' } },
  { id: 'S3-R060', path: '/externalservicesCB/CreditBureau/mapcblp', screen: 'cb-map-lp' },
];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function registerS3(angularjs: any, moduleName: string): void {
  Object.assign(SCREENS, S3_SCREENS);
  angularjs.module(moduleName).config([
    '$routeProvider',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ($routeProvider: any) => {
      for (const route of S3_ROUTES) {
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
