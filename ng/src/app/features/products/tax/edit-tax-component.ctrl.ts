// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/product/tax/EditTaxComponentController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../legacy-screen';

export const EditTaxComponentControllerDeps = ["$scope","ResourceFactory","$routeParams","$location","dateFilter"];
export function EditTaxComponentController(scope, resourceFactory,routeParams, location, dateFilter) {

            scope.start = {};
            scope.start.date = new Date();
            scope.restrictDate = new Date('2025-06-22');
            scope.formData = {};
            resourceFactory.taxcomponent.get({taxComponentId: routeParams.taxComponentId, template: 'true'},function (data) {
                scope.taxComponent = data;
                if (data.startDate) {
                    scope.start.date = new Date(data.startDate);
                }
                scope.formData = {
                    name: scope.taxComponent.name,
                    percentage: scope.taxComponent.percentage
                }
            });


            scope.submit = function () {
                this.formData.locale = scope.optlang.code;
                var reqDate = dateFilter(scope.start.date, scope.df);
                this.formData.dateFormat = scope.df;
                this.formData.startDate = reqDate;
                resourceFactory.taxcomponent.put({taxComponentId: routeParams.taxComponentId},this.formData, function (data) {
                    location.path('/viewtaxcomponent/' + data.resourceId);
                });
            };
        }
