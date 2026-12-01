// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/product/ViewShareProductController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../legacy-screen';

export const ViewShareProductControllerDeps = ["$scope","$routeParams","$location","$anchorScroll","ResourceFactory"];
export function ViewShareProductController(scope, routeParams, location, anchorScroll, resourceFactory) {
            resourceFactory.shareProduct.get({shareProductId: routeParams.id}, function (data) {
                scope.shareproduct = data;
                scope.hasAccounting = data.accountingRule.id == 2 ? true : false;
            });

            scope.scrollto = function (link) {
                location.hash(link);
                anchorScroll();

            };
        }
