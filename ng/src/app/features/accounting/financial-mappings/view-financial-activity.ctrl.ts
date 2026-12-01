// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/accounting/ViewFinancialActivityController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../../products/legacy-screen';

export const ViewFinancialActivityControllerDeps = ["$scope","ResourceFactory","$routeParams","$location","$uibModal"];
export function ViewFinancialActivityController(scope, resourceFactory, routeParams, location, $uibModal) {
            resourceFactory.officeToGLAccountMappingResource.get({mappingId: routeParams.mappingId},function (data) {
                scope.mapping = data;
            });

            scope.deletemapping = function () {
                $uibModal.open({
                    templateUrl: 'deletemapping.html',
                    controller: annotate(AccRuleDeleteCtrl, ['$scope', '$uibModalInstance'])
                });
            };
            var AccRuleDeleteCtrl = function ($scope, $uibModalInstance) {
                $scope.delete = function () {
                    resourceFactory.officeToGLAccountMappingResource.delete({mappingId: routeParams.mappingId}, {}, function (data) {
                        $uibModalInstance.close('delete');
                        location.path('/financialactivityaccountmappings');
                    });
                };
                $scope.cancel = function () {
                    $uibModalInstance.dismiss('cancel');
                };
            };
            AccRuleDeleteCtrl.$inject = ['$scope', '$uibModalInstance'];
        }
