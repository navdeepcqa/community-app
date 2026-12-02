// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/product/ViewRateController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../legacy-screen';

export const ViewRateControllerDeps = ["$scope","$routeParams","ResourceFactory","$location","$uibModal"];
export function ViewRateController(scope, routeParams, resourceFactory, location, $uibModal) {
            scope.rate = [];
            scope.choice = 0;
            resourceFactory.rateResource.getRate({rateId: routeParams.rateId}, function (data) {
                scope.rate = data;
            });


        }
