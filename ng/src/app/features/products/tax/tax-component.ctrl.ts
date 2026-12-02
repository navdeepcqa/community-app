// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/product/tax/TaxComponentController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../legacy-screen';

export const TaxComponentControllerDeps = ["$scope","ResourceFactory","$location"];
export function TaxComponentController(scope, resourceFactory, location) {
            scope.taxcomponents = [];

            scope.routeTo = function (id) {
                location.path('/viewtaxcomponent/' + id);
            };


            resourceFactory.taxcomponent.getAll(function (data) {
                scope.taxcomponents = data;
            });
        }
