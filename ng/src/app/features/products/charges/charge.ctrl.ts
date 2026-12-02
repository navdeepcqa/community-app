// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/product/ChargeController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../legacy-screen';

export const ChargeControllerDeps = ["$scope","ResourceFactory","$location"];
export function ChargeController(scope, resourceFactory, location) {
            scope.charges = [];

            scope.routeTo = function (id) {
                location.path('/viewcharge/' + id);
            };

            if (!scope.searchCriteria.charges) {
                scope.searchCriteria.charges = null;
                scope.saveSC();
            }
            scope.filterText = scope.searchCriteria.charges || '';

            scope.onFilter = function () {
                scope.searchCriteria.charges = scope.filterText;
                scope.saveSC();
            };

            scope.ChargesPerPage =15;
            scope.$broadcast('ChargeDataLoadingStartEvent');
            resourceFactory.chargeResource.getAllCharges(function (data) {
                scope.charges = data;
                scope.$broadcast('ChargeDataLoadingCompleteEvent');
            });
        }
