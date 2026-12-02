// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/savings/ListOnHoldTransactionController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../../products/legacy-screen';

export const ListOnHoldTransactionControllerDeps = ["$scope","ResourceFactory","PaginatorService","$routeParams","dateFilter"];
export function ListOnHoldTransactionController(scope, resourceFactory, paginatorService, routeParams, dateFilter) {

            scope.fromPath = routeParams.fromPath;
            scope.fromPathId = routeParams.fromPathId;
            scope.transactions = [];

            var fetchFunction = function (offset, limit, callback) {
                var params = {};
                params.offset = offset;
                params.limit = limit;
                params.locale = scope.optlang.code;
                params.dateFormat = scope.df;
                params.guarantorFundingId = routeParams.fundingId;
                params.savingsId = routeParams.savingsId;

                resourceFactory.savingsOnHoldTrxnsResource.get(params, callback);
            };

            scope.transactions = paginatorService.paginate(fetchFunction, 14);
        }
