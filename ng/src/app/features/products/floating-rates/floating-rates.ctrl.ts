// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/product/floatingrates/FloatingRatesController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../legacy-screen';

export const FloatingRatesControllerDeps = ["$scope","ResourceFactory","$location","dateFilter","$translate"];
export function FloatingRatesController(scope, resourceFactory, location, dateFilter, translate) {
            scope.floatingrates = [];

            scope.routeTo = function (floatingRateId) {
                location.path('/viewfloatingrate/' + floatingRateId);
            };

            resourceFactory.floatingrates.getAll(function (data) {
                scope.floatingrates = data;
            });
        }
