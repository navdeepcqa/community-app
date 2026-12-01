// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/accounting/provisioning/ViewProvisioningJournalEntriesController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../../products/legacy-screen';

export const ViewProvisioningJournalEntriesControllerDeps = ["$scope","$routeParams","PaginatorService","ResourceFactory","$location","$uibModal"];
export function ViewProvisioningJournalEntriesController(scope, routeParams, paginatorService, resourceFactory, location, $uibModal) {
            scope.charge = [];
            scope.choice = 0;
            scope.transactions = [];
            var fetchFunction = function (offset, limit, callback) {
                var params = {};
                params.entryId = routeParams.entryId ;
                params.offset = offset;
                params.limit = limit;
                scope.saveSC();
                resourceFactory.provisioningjournals.get(params, callback);
            };

            paginatorService.currentOffset = 0 ;
            scope.transactions = paginatorService.paginate(fetchFunction, 10);
            scope.displayResults = true;

            scope.submit = function () {
                resourceFactory.provisioningentries.createJournals({entryId: routeParams.entryId}, this.formData, function (data) {
                    location.path('/viewprovisioningentries/');
                });
            };
        }
