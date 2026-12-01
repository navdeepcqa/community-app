// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/product/floatingrates/ViewFloatingRateController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../legacy-screen';

export const ViewFloatingRateControllerDeps = ["$scope","$routeParams","ResourceFactory","$location","dateFilter","$translate"];
export function ViewFloatingRateController(scope, routeParams, resourceFactory, location, dateFilter, translate) {
            resourceFactory.floatingrates.get({floatingRateId: routeParams.floatingRateId}, function (data) {
                scope.id = data.id ;
                scope.name = data.name ;
                scope.isBaseLendingRate = data.isBaseLendingRate;
                scope.isActive = data.isActive ;
                scope.createdBy = data.createdBy ;
                scope.ratePeriods = data.ratePeriods ;
            });


        }
