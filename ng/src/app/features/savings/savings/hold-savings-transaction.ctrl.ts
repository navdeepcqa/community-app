// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/savings/HoldSavingsTransactionController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../../products/legacy-screen';

export const HoldSavingsTransactionControllerDeps = ["$scope","ResourceFactory","$routeParams","$location","$route"];
export function HoldSavingsTransactionController(scope, resourceFactory, routeParams, location, route) {

            scope.loanOfficers = [];
            //scope.transactiondata = {};
            scope.formData = {};
            scope.staffData = {};
            scope.paramData = {};
            scope.savingsId = routeParams.savingsId;
            scope.showHoldAccount = false;
            scope.showHoldTransaction = false;
            scope.savingaccountdetails = [];

            resourceFactory.savingsResource.get({accountId: scope.savingsId, associations: 'all'}, function (data) {
                scope.savingaccountdetails = data;
            });

            resourceFactory.codeValueResource.getAllCodeValues({codeId: 38}, function (data) {
                scope.reasons = data;
            });

            scope.cancel = function () {
                location.path('/viewsavingaccount/' + scope.savingsId);
            };

            scope.releasefund = function (transactionId) {
                resourceFactory.savingsAccountReleaseTransactionResource.post({savingsId: scope.savingsId, transactionId: transactionId}, function () {
                        scope.showrefunded = true;
                        route.reload();
                });
            };

        }
