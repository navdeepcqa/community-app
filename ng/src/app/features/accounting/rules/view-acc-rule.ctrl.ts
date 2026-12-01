// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/accounting/ViewAccRuleController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../../products/legacy-screen';

export const ViewAccRuleControllerDeps = ["$scope","ResourceFactory","$routeParams","$location","$uibModal"];
export function ViewAccRuleController(scope, resourceFactory, routeParams, location, $uibModal) {

            resourceFactory.accountingRulesResource.getById({accountingRuleId: routeParams.id}, function (data) {
                scope.rule = data;
            });
            scope.deleteRule = function () {
                $uibModal.open({
                    templateUrl: 'deleteaccrule.html',
                    controller: annotate(AccRuleDeleteCtrl, ['$scope', '$uibModalInstance'])
                });
            };
            var AccRuleDeleteCtrl = function ($scope, $uibModalInstance) {
                $scope.delete = function () {
                    resourceFactory.accountingRulesResource.delete({accountingRuleId: routeParams.id}, {}, function (data) {
                        $uibModalInstance.close('delete');
                        location.path('/accounting_rules');
                    });
                };
                $scope.cancel = function () {
                    $uibModalInstance.dismiss('cancel');
                };
            };
            AccRuleDeleteCtrl.$inject = ['$scope', '$uibModalInstance'];

        }
