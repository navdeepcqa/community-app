// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/product/ShareProductController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../legacy-screen';

export const ShareProductControllerDeps = ["$scope","ResourceFactory","$location"];
export function ShareProductController(scope, resourceFactory, location) {
            scope.shareproducts = [];

            scope.routeTo = function (id) {
                location.path('/viewshareproduct/' + id);
            };

            if (!scope.searchCriteria.savingP) {
                scope.searchCriteria.savingP = null;
                scope.saveSC();
            }
            scope.filterText = scope.searchCriteria.savingP || '';

            scope.onFilter = function () {
                scope.searchCriteria.savingP = scope.filterText;
                scope.saveSC();
            };

            scope.ShareProductsPerPage = 15;

            scope.$broadcast('ShareProductDataLoadingStartEvent');
            resourceFactory.shareProduct.getAll(function(data) {
                scope.shareproducts = data;
                scope.$broadcast('ShareProductDataLoadingCompleteEvent');
            });
        }
