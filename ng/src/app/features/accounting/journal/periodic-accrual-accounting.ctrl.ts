// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/accounting/PeriodicAccrualAccountingController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../../products/legacy-screen';

export const PeriodicAccrualAccountingControllerDeps = ["$scope","ResourceFactory","$location","$translate","$routeParams","dateFilter"];
export function PeriodicAccrualAccountingController(scope, resourceFactory, location, translate, routeParams, dateFilter) {
            scope.first = {};
            scope.formData = {};
            scope.accrueTill = new Date();
            scope.restrictDate = new Date();

            scope.submit = function () {
                var reqDate = dateFilter(scope.accrueTill, scope.df);
                this.formData.locale = scope.optlang.code;
                this.formData.dateFormat = scope.df;
                this.formData.tillDate = reqDate;
                resourceFactory.periodicAccrualAccountingResource.run(this.formData, function (data) {
                    location.path('/accounting');
                });
            }
        }
