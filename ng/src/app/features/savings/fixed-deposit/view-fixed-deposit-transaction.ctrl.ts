// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/deposits/fixed/ViewFixedDepositTransactionController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../../products/legacy-screen';

export const ViewFixedDepositTransactionControllerDeps = ["$scope","ResourceFactory","$location","$routeParams","dateFilter"];
export function ViewFixedDepositTransactionController(scope, resourceFactory, location, routeParams, dateFilter) {
            scope.flag = false;
            resourceFactory.fixedDepositTrxnsResource.get({savingsId: routeParams.accountId, transactionId: routeParams.transactionId}, function (data) {
                scope.transaction = data;
                if (scope.transaction.transactionType.value == 'Transfer' || scope.transaction.reversed == 'true') {
                    scope.flag = true;
                }
            });

            scope.undoTransaction = function (accountId, transactionId) {
                var params = {savingsId: accountId, transactionId: transactionId, command: 'undo'};
                var formData = {dateFormat: scope.df, locale: scope.optlang.code, transactionAmount: 0};
                formData.transactionDate = dateFilter(new Date(), scope.df);
                resourceFactory.fixedDepositTrxnsResource.save(params, formData, function (data) {
                    location.path('/viewfixeddepositaccount/' + data.savingsId);
                });
            };
        }
