// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/product/tax/ViewTaxGroupController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../legacy-screen';

export const ViewTaxGroupControllerDeps = ["$scope","ResourceFactory","$routeParams"];
export function ViewTaxGroupController(scope, resourceFactory, routeParams) {

            resourceFactory.taxgroup.get({taxGroupId: routeParams.taxGroupId, template: 'false'},function (data) {
                scope.taxgroup = data;
            });

        }
