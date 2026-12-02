// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/product/CollateralController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../legacy-screen';

export const CollateralControllerDeps = ["$scope","ResourceFactory","$location"];
export function CollateralController(scope, resourceFactory, location) {

            scope.routeTo = function (id) {
                location.path('/viewcollateral/' + id);
            };

            scope.CollateralPerPage =15;
            resourceFactory.collateralResource.getAllCollaterals(function (data) {
                scope.collaterals = data;
            });
        }
