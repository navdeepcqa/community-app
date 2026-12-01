import { MigratedRoute, ScreenLoader } from '../organization/s2-routes';

/** Slice S9 (Reports & misc.): screen key → lazy loader (one chunk per screen). Generated from appendix A; see build-s4.md. */
export const S9_SCREENS: Record<string, ScreenLoader> = {
  'r-templates': () => import('./templates/templates.component').then((m) => m.TemplatesComponent),
  'r-createtemplate': () => import('./templates/createtemplate.component').then((m) => m.CreatetemplateComponent),
  'r-viewtemplate': () => import('./templates/viewtemplate.component').then((m) => m.ViewtemplateComponent),
  'r-edittemplate': () => import('./templates/edittemplate.component').then((m) => m.EdittemplateComponent),
  'r-viewsurvey': () => import('./surveys/viewsurvey.component').then((m) => m.ViewsurveyComponent),
  'r-viewclientsurvey': () => import('./surveys/viewclientsurvey.component').then((m) => m.ViewclientsurveyComponent),
  'r-glresults': () => import('./search/glresults.component').then((m) => m.GlresultsComponent),
  'r-view-reports': () => import('./reports/view-reports.component').then((m) => m.ViewReportsComponent),
  'r-run-reports': () => import('./reports/run-reports.component').then((m) => m.RunReportsComponent),
  'r-xbrl': () => import('./reports/xbrl.component').then((m) => m.XbrlComponent),
  'r-xbrlreport': () => import('./reports/xbrlreport.component').then((m) => m.XbrlreportComponent),
  'r-productivecollectionsheet': () => import('./collection/productivecollectionsheet.component').then((m) => m.ProductivecollectionsheetComponent),
  'r-collectionsheet': () => import('./collection/collectionsheet.component').then((m) => m.CollectionsheetComponent),
  'r-individualcollectionsheet': () => import('./collection/individualcollectionsheet.component').then((m) => m.IndividualcollectionsheetComponent),
  'r-advsearch': () => import('./search/advsearch.component').then((m) => m.AdvsearchComponent),
  'r-surveys': () => import('./surveys/surveys.component').then((m) => m.SurveysComponent),
  'r-createsurvey': () => import('./surveys/createsurvey.component').then((m) => m.CreatesurveyComponent),
  'r-editsurvey': () => import('./surveys/editsurvey.component').then((m) => m.EditsurveyComponent),
  'r-adhocquerylists': () => import('./adhocquery/adhocquerylists.component').then((m) => m.AdhocquerylistsComponent),
  'r-createadhocquery': () => import('./adhocquery/createadhocquery.component').then((m) => m.CreateadhocqueryComponent),
  'r-viewadhocquery': () => import('./adhocquery/viewadhocquery.component').then((m) => m.ViewadhocqueryComponent),
  'r-editadhocquery': () => import('./adhocquery/editadhocquery.component').then((m) => m.EditadhocqueryComponent),
  'r-createuser': () => import('./selfservice/createuser.component').then((m) => m.CreateuserComponent),
};

/** S9 routes (appendix A S9-R001..R023) re-pointed at S1's lazy `<mifos-route>` host. */
export const S9_ROUTES: MigratedRoute[] = [
  { id: 'S9-R001', path: '/templates', screen: 'r-templates', inputs: { routeParams: '*' } },
  { id: 'S9-R002', path: '/createtemplate', screen: 'r-createtemplate', inputs: { routeParams: '*' } },
  { id: 'S9-R003', path: '/viewtemplate/:id', screen: 'r-viewtemplate', inputs: { routeParams: '*' } },
  { id: 'S9-R004', path: '/edittemplate/:id', screen: 'r-edittemplate', inputs: { routeParams: '*' } },
  { id: 'S9-R005', path: '/viewsurvey/:id', screen: 'r-viewsurvey', inputs: { routeParams: '*' } },
  { id: 'S9-R006', path: '/clients/survey/:clientId', screen: 'r-viewclientsurvey', inputs: { routeParams: '*' } },
  { id: 'S9-R007', path: '/search/:query', screen: 'r-glresults', inputs: { routeParams: '*' } },
  { id: 'S9-R008', path: '/reports/:type', screen: 'r-view-reports', inputs: { routeParams: '*' } },
  { id: 'S9-R009', path: '/run_report/:name', screen: 'r-run-reports', inputs: { routeParams: '*' } },
  { id: 'S9-R010', path: '/xbrl', screen: 'r-xbrl', inputs: { routeParams: '*' } },
  { id: 'S9-R011', path: '/xbrlreport', screen: 'r-xbrlreport', inputs: { routeParams: '*' } },
  { id: 'S9-R012', path: '/productivesheet/:officeId/:officeName/:meetingDate/:staffId', screen: 'r-productivecollectionsheet', inputs: { routeParams: '*' } },
  { id: 'S9-R013', path: '/entercollectionsheet', screen: 'r-collectionsheet', inputs: { routeParams: '*' } },
  { id: 'S9-R014', path: '/individualcollectionsheet', screen: 'r-individualcollectionsheet', inputs: { routeParams: '*' } },
  { id: 'S9-R015', path: '/advsearch', screen: 'r-advsearch', inputs: { routeParams: '*' } },
  { id: 'S9-R016', path: '/surveys', screen: 'r-surveys', inputs: { routeParams: '*' } },
  { id: 'S9-R017', path: '/surveys/add', screen: 'r-createsurvey', inputs: { routeParams: '*' } },
  { id: 'S9-R018', path: '/editsurvey/:id', screen: 'r-editsurvey', inputs: { routeParams: '*' } },
  { id: 'S9-R019', path: '/adhocquery/', screen: 'r-adhocquerylists', inputs: { routeParams: '*' } },
  { id: 'S9-R020', path: '/createadhocquery/', screen: 'r-createadhocquery', inputs: { routeParams: '*' } },
  { id: 'S9-R021', path: '/viewadhocquery/:id', screen: 'r-viewadhocquery', inputs: { routeParams: '*' } },
  { id: 'S9-R022', path: '/editadhocquery/:id', screen: 'r-editadhocquery', inputs: { routeParams: '*' } },
  { id: 'S9-R023', path: '/selfservice/createuser/:clientId', screen: 'r-createuser', inputs: { routeParams: '*' } },
];

/**
 * Appendix A routes whose legacy view file does not exist (dead links in the original app). On the baseline, opening
 * them fails to load the template and ngRoute keeps the previous page on screen; leaving the legacy route definition
 * in place keeps exactly that behaviour, so there is no screen to migrate. They are removed with AngularJS in S10.
 */
export const S9_DEAD_ROUTES: { id: string; path: string; view: string }[] = [

];
