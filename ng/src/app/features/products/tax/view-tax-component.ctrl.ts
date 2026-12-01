// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/product/tax/ViewTaxComponentController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../legacy-screen';

export const ViewTaxComponentControllerDeps = ["$scope","ResourceFactory","$routeParams"];
export function ViewTaxComponentController(scope, resourceFactory, routeParams) {

            resourceFactory.taxcomponent.get({taxComponentId: routeParams.taxComponentId, template: 'true'},function (data) {
                scope.taxComponent = data;
            });

        }
