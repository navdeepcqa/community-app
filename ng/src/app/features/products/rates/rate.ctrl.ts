// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/product/RateController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../legacy-screen';

export const RateControllerDeps = ["$scope","ResourceFactory","$location"];
export function RateController(scope, resourceFactory, location) {
            scope.rates = [];

            scope.routeTo = function (id) {
                location.path('/viewrate/' + id);
            };

            if (!scope.searchCriteria.rates) {
                scope.searchCriteria.rates = null;
                scope.saveSC();
            }
            scope.filterText = scope.searchCriteria.rates || '';

            scope.onFilter = function () {
                scope.searchCriteria.rates = scope.filterText;
                scope.saveSC();
            };

            scope.RatesPerPage = 15;
            resourceFactory.rateResource.getAllRates(function (data) {
                scope.rates = data;
            });
        }
