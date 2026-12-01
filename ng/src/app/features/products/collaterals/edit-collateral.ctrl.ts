// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/product/EditCollateralController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../legacy-screen';

export const EditCollateralControllerDeps = ["$scope","ResourceFactory","$routeParams","$location"];
export function EditCollateralController(scope, resourceFactory, routeParams, location) {

            scope.collateralId = routeParams.id;

            resourceFactory.collateralTemplateResource.getAllCurrency(function (data) {
                scope.currencyOptions = data;
            });

            resourceFactory.collateralResource.get({collateralId: scope.collateralId}, function (data) {
                scope.collateral = data;
                scope.formData = {
                    name: data.name,
                    unitType: data.unitType,
                    basePrice: data.basePrice,
                    type: data.quality,
                    pctToBase: data.pctToBase,
                    currency: data.currency
                };
            });

            scope.cancel = function () {
                location.path('/collaterals');
            };

            scope.submit = function () {
                this.formData.locale = scope.optlang.code;
                resourceFactory.collateralResource.update({collateralId: scope.collateralId}, this.formData, function (data) {
                    location.path('/viewcollateral/' + scope.collateralId);
                });
            };

        }
