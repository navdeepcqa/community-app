// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/template/ViewTemplateController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../../products/legacy-screen';

export const ViewTemplateControllerDeps = ["$scope","$routeParams","ResourceFactory","$location","$uibModal","$sce"];
export function ViewTemplateController(scope, routeParams, resourceFactory, location, $uibModal, $sce) {
            resourceFactory.templateResource.getTemplateDetails({templateId: routeParams.id}, function (data) {
                scope.template = data;
                scope.templateText = $sce.trustAsHtml(data.text);
            });
            scope.deleteTemplate = function () {
                $uibModal.open({
                    templateUrl: 'deletetemplate.html',
                    controller: annotate(TemplateDeleteCtrl, ['$scope', '$uibModalInstance'])
                });
            };
            var TemplateDeleteCtrl = function ($scope, $uibModalInstance) {
                $scope.delete = function () {
                    resourceFactory.templateResource.delete({templateId: routeParams.id}, {}, function (data) {
                        $uibModalInstance.close('delete');
                        location.path('/templates');
                        // added dummy request param because Content-Type header gets removed
                        // if the request does not contain any data (a request body)
                    });
                };
                $scope.cancel = function () {
                    $uibModalInstance.dismiss('cancel');
                };
            };
            TemplateDeleteCtrl.$inject = ['$scope', '$uibModalInstance'];
        }
