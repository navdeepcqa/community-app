// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/accounting/ViewTransactionController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../../products/legacy-screen';

export const ViewTransactionControllerDeps = ["$scope","$routeParams","ResourceFactory","$location","$route","$uibModal"];
export function ViewTransactionController(scope, routeParams, resourceFactory, location, route, $uibModal) {
            var reverseData; // legacy implicit globals
            scope.flag = false;
            scope.manualEntry = false;
            scope.productName = routeParams.productName;
            scope.clientName = routeParams.clientName;
            scope.accountNo = routeParams.accountNo;
            scope.clientId = routeParams.clientId;
            scope.loanId = routeParams.loanId;
            scope.groupId = routeParams.groupId;
            scope.groupName = routeParams.groupName;
            scope.journalEntryTransactionId = routeParams.transactionId;
            if(scope.journalEntryTransactionId != null && scope.journalEntryTransactionId !=""){
                scope.journalEntryTransactionId = scope.journalEntryTransactionId.substring(1,scope.journalEntryTransactionId.length);
            }


            resourceFactory.journalEntriesResource.get({transactionId: routeParams.transactionId, transactionDetails:true}, function (data) {
                scope.transactionNumber = routeParams.transactionId;
                scope.transactions = data.pageItems;
                for (var i in data.pageItems) {
                    scope.manualEntry = data.pageItems[i].manualEntry;
                    if (data.pageItems[i].reversed == false) {
                        scope.flag = true;
                    }
                }
            });
            scope.confirmation = function () {
                $uibModal.open({
                    templateUrl: 'confirmation.html',
                    controller: annotate(ConfirmationCtrl, ['$scope', '$uibModalInstance', 'id']),
                    resolve: {
                        id: function () {
                            return scope.trxnid;
                        }
                    }
                });
            };

            var ConfirmationCtrl = function ($scope, $uibModalInstance, id) {
                $scope.transactionnumber = id.transactionId;
                $scope.redirect = function () {
                    $uibModalInstance.close('delete');
                    location.path('/viewtransactions/' + id.transactionId);
                };
                $scope.cancel = function () {
                    $uibModalInstance.dismiss('cancel');
                };
            };
            ConfirmationCtrl.$inject = ['$scope', '$uibModalInstance', 'id'];

            scope.showTransaction = function (transaction) {
                scope.transaction = transaction;
                $uibModal.open({
                    templateUrl: 'viewjournalentry.html',
                    controller: annotate(ViewJournalEntryCtrl, ['$scope', '$uibModalInstance', 'transaction']),
                    resolve: {
                        transaction: function () {
                            return scope.transaction;
                        }
                    }
                });
            };

            var ViewJournalEntryCtrl = function ($scope, $uibModalInstance, transaction) {
                $scope.transaction = transaction;
                $scope.cancel = function () {
                    $uibModalInstance.dismiss('cancel');
                };
            };
            ViewJournalEntryCtrl.$inject = ['$scope', '$uibModalInstance', 'transaction'];

            scope.reverseTransaction = function (transactionId) {
                $uibModal.open({
                    templateUrl: 'reverseTransaction.html',
                    controller: annotate(ReverseJournalEntriesCtrl, ['$scope', '$uibModalInstance', 'transactionId']),
                    resolve: {
                        transactionId: function () {
                            return transactionId;
                        }
                    }
                });
            }

            var ReverseJournalEntriesCtrl = function ($scope, $uibModalInstance, transactionId) {
                $scope.data = {
                    reverseComments:""
                };
                $scope.reverse = function () {
                    reverseData = {transactionId: transactionId, comments: $scope.data.reverseComments};
                    resourceFactory.journalEntriesResource.reverse(reverseData, function (data) {
                    $uibModalInstance.dismiss('cancel');

                    scope.trxnid = data;
                    scope.confirmation();

                    route.reload();

                    });
                };
                $scope.cancel = function () {
                    $uibModalInstance.dismiss('cancel');
                };
            };
            ReverseJournalEntriesCtrl.$inject = ['$scope', '$uibModalInstance', 'transactionId'];

        }
