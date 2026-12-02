// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/product/ViewCollateralController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../legacy-screen';

export const ViewCollateralControllerDeps = ["$scope","ResourceFactory","$routeParams","$location","$uibModal"];
export function ViewCollateralController(scope, resourceFactory, routeParams, location, $uibModal) {

            scope.collateralId = routeParams.id;
            resourceFactory.collateralResource.get({collateralId: scope.collateralId}, function (data) {
                scope.collateral = data;
            });

            scope.deleteCollateral = function () {
                $uibModal.open({
                    templateUrl: 'deletecollateralprod.html',
                    controller: annotate(CollateralDeleteCtrl, ['$scope', '$uibModalInstance'])
                });
            };

            var CollateralDeleteCtrl = function ($scope, $uibModalInstance) {
                $scope.delete = function () {
                    resourceFactory.collateralResource.delete({collateralId: scope.collateralId}, function (data) {
                        $uibModalInstance.close('delete');
                        location.path('/viewcollateral/' + scope.collateralId);
                    });
                };
                $scope.cancel = function () {
                    $uibModalInstance.dismiss('cancel');
                };
            };
        }
