// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/product/productmix/ProductMixController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../legacy-screen';

export const ProductMixControllerDeps = ["$scope","ResourceFactory","$location"];
export function ProductMixController(scope, resourceFactory, location) {
            scope.productmixes = [];
            scope.routeTo = function (id) {
                location.path('/viewproductmix/' + id);
            };
            resourceFactory.loanProductResource.getAllLoanProducts({associations: 'productMixes'}, function (data) {
                scope.productmixes = data;
            });
        }
