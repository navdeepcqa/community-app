// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/adhocquery/ViewAdHocQueryController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../../products/legacy-screen';

export const ViewAdHocQueryControllerDeps = ["$scope","$routeParams","$route","$location","ResourceFactory","$uibModal"];
export function ViewAdHocQueryController(scope, routeParams, route, location, resourceFactory, $modal) {
            scope.adhocquery = [];
            scope.formData = {};
            scope.customReportRunFrequencyFieldShow = false;
            resourceFactory.adHocQueryResource.get({'adHocId': routeParams.id}, function (data) {
                scope.adhocquery = data;

                scope.customReportRunFrequencyFieldShow = data.reportRunFrequency === 5;
                for (var i = 0; i < data.reportRunFrequencies.length; i+= 1) {
                    if (data.reportRunFrequency === data.reportRunFrequencies[i].id) {
                        data.reportRunFrequency = data.reportRunFrequencies[i].code;
                        break;
                    }
                }
            });
            
            var AdHocDeleteCtrl = function ($scope, $uibModalInstance) {
                $scope.delete = function () {
                    resourceFactory.adHocQueryResource.delete({adHocId: routeParams.id}, {}, function (data) {
                        $uibModalInstance.close('delete');
                        location.path('/adhocquery');
                        // added dummy request param because Content-Type header gets removed
                        // if the request does not contain any data (a request body)
                    });
                };
                $scope.cancel = function () {
                    $uibModalInstance.dismiss('cancel');
                };
            };
            AdHocDeleteCtrl.$inject = ['$scope', '$uibModalInstance'];

            scope.deleteadhocquery = function () {
                $modal.open({
                    templateUrl: 'deleteadhocquery.html',
                    controller: annotate(AdHocDeleteCtrl, ['$scope', '$uibModalInstance'])
                });
            };
        }
