// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/accounting/provisioning/CreateProvisoningEntriesController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../../products/legacy-screen';

export const CreateProvisoningEntriesControllerDeps = ["$scope","ResourceFactory","$location","dateFilter","$translate"];
export function CreateProvisoningEntriesController(scope, resourceFactory, location, dateFilter, translate) {
            scope.template = [];
            scope.formData = {};
            scope.translate = translate;
            scope.submitteddate = new Date();

            scope.submit = function () {
                this.formData.locale = scope.optlang.code;
                this.formData.dateFormat = scope.df;
                this.formData.date = dateFilter(this.submitteddate, scope.df);
                resourceFactory.provisioningentries.post(this.formData, function (data) {
                    location.path('/viewprovisioningentry/' + data.resourceId);

                });
            };
        }
