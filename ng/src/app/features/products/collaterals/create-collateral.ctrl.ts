// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/product/CreateCollateralController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../legacy-screen';

export const CreateCollateralControllerDeps = ["$scope","ResourceFactory","$routeParams","$location"];
export function CreateCollateralController(scope, resourceFactory, routeParams, location) {

            scope.currencyOptions = [];
            scope.formData = {};
            scope.collateralId = routeParams.id;
            resourceFactory.collateralTemplateResource.getAllCurrency(function (data) {
                scope.currencyOptions = data;
            });

            scope.cancel = function () {
                location.path('/collaterals/');
            };

            scope.submit = function () {
                this.formData.locale = scope.optlang.code;
                resourceFactory.collateralResource.save(this.formData, function (data) {
                    location.path('/viewcollateral/' + data.resourceId);
                });
            };

        }
