// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/product/ViewSavingProductController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../legacy-screen';

export const ViewSavingProductControllerDeps = ["$scope","$routeParams","$location","$anchorScroll","ResourceFactory"];
export function ViewSavingProductController(scope, routeParams, location, anchorScroll, resourceFactory) {
            resourceFactory.savingProductResource.get({savingProductId: routeParams.id, template: 'true'}, function (data) {
                scope.savingproduct = data;
                scope.hasAccounting = data.accountingRule.id == 2 ? true : false;
            });

            scope.scrollto = function (link) {
                location.hash(link);
                anchorScroll();

            };
        }
