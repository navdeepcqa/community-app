// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/product/EditRateController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../legacy-screen';

export const EditRateControllerDeps = ["$scope","ResourceFactory","$location","$routeParams","dateFilter"];
export function EditRateController(scope, resourceFactory, location, routeParams, dateFilter) {
            scope.template = [];
            scope.showdatefield = false;
            scope.repeatEvery = false;
            scope.first = {};
            scope.flag = false;
            scope.showPenalty = true ;


            resourceFactory.rateResource.getRate({rateId: routeParams.rateId}, function (data) {
                scope.template = data;

                scope.formData = {
                    id: data.id,
                    name: data.name,
                    active: data.active,
                    percentage: data.percentage,
                    productApply : data.productApply
                };


            });


            scope.submit = function () {
                this.formData.locale = scope.optlang.code;
                this.formData.active = this.formData.active || false;
                resourceFactory.rateResource.update({rateId: routeParams.rateId}, this.formData, function (data) {
                    location.path('/viewrate/' + routeParams.rateId);
                });
            };
        }
