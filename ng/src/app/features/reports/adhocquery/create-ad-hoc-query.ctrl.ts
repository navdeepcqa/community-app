// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/adhocquery/CreateAdHocQueryController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../../products/legacy-screen';

export const CreateAdHocQueryControllerDeps = ["$scope","$location","ResourceFactory"];
export function CreateAdHocQueryController(scope, location, resourceFactory) {
            scope.formData = {};
            scope.template = {};
            scope.customReportRunFrequencyFieldShow = false;

            resourceFactory.adHocQueryTemplateResource.get(function(data) {
              scope.template = data;
            });

            scope.reportRunFrequencySelected = function(id) {
              scope.customReportRunFrequencyFieldShow = id === 5;
            };

            scope.submit = function () {
                resourceFactory.adHocQueryResource.save(this.formData, function (data) {
                	//alert(this.formData.isActive);
                	//this.formData.isActive=this.formData.isActive ? 1 : 0;
                    location.path("/viewadhocquery/" + data.resourceId);
                });
            };
        }
