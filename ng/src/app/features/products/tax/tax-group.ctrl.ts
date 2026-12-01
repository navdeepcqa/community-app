// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/product/tax/TaxGroupController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../legacy-screen';

export const TaxGroupControllerDeps = ["$scope","ResourceFactory","$location"];
export function TaxGroupController(scope, resourceFactory, location) {
            scope.taxgroups = [];

            scope.routeTo = function (id) {
                location.path('/viewtaxgroup/' + id);
            };


            resourceFactory.taxgroup.getAll(function (data) {
                scope.taxgroups = data;
            });
        }
