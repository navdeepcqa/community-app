// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/accounting/ViewAccountingClosureController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../../products/legacy-screen';

export const ViewAccountingClosureControllerDeps = ["$scope","ResourceFactory","$location","$routeParams","$uibModal"];
export function ViewAccountingClosureController(scope, resourceFactory, location, routeParams, $uibModal) {
            scope.accountClosure = {};
            scope.choice = 0;
            resourceFactory.accountingClosureResource.getView({accId: routeParams.id}, function (data) {
                scope.accountClosure = data;
            });
            scope.deleteAcc = function () {
                $uibModal.open({
                    templateUrl: 'deleteacc.html',
                    controller: annotate(AccDeleteCtrl, ['$scope', '$uibModalInstance'])
                });
            };
            var AccDeleteCtrl = function ($scope, $uibModalInstance) {
                $scope.delete = function () {
                    resourceFactory.accountingClosureResource.delete({accId: routeParams.id}, {}, function (data) {
                        $uibModalInstance.close('delete');
                        location.path('/accounts_closure');
                    });
                };
                $scope.cancel = function () {
                    $uibModalInstance.dismiss('cancel');
                };
            };
            AccDeleteCtrl.$inject = ['$scope', '$uibModalInstance'];

        }
