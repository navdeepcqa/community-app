// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/product/FixedDepositProductController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../legacy-screen';

export const FixedDepositProductControllerDeps = ["$scope","ResourceFactory","$location"];
export function FixedDepositProductController(scope, resourceFactory, location) {
            scope.routeTo = function (id) {
                location.path('/viewfixeddepositproduct/' + id);
            };

            if (!scope.searchCriteria.fdp) {
                scope.searchCriteria.fdp = null;
                scope.saveSC();
            }
            scope.filterText = scope.searchCriteria.fdp || '';

            scope.onFilter = function () {
                scope.searchCriteria.fdp = scope.filterText;
                scope.saveSC();
            };

            scope.FixedDepositsPerPage = 15;
            resourceFactory.fixedDepositProductResource.getAllFixedDepositProducts(function (data) {
                scope.depositproducts = data;
            });
        }
