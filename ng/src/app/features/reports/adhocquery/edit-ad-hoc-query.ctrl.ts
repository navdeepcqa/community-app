// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/adhocquery/EditAdHocQueryController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../../products/legacy-screen';

export const EditAdHocQueryControllerDeps = ["$scope","$routeParams","ResourceFactory","$location"];
export function EditAdHocQueryController(scope, routeParams, resourceFactory, location) {

            scope.formData = {};
            scope.adhocquery = [];
            scope.template = {};
            scope.customReportRunFrequencyFieldShow = false;

            resourceFactory.adHocQueryResource.get({adHocId: routeParams.id, template: 'true'}, function (data) {
                scope.formData.name = data.name;
                scope.formData.query = data.query;
                scope.formData.tableFields = data.tableFields;
                scope.formData.tableName = data.tableName;
                scope.adHocId = data.id;
                scope.formData.isActive=data.isActive;
                scope.formData.email=data.email;
                scope.formData.email=data.email;
                scope.formData.email=data.email;
                scope.formData.reportRunFrequency= data.reportRunFrequency;
                scope.formData.reportRunEvery= data.reportRunEvery;
                scope.template.reportRunFrequencies= data.reportRunFrequencies;
                scope.customReportRunFrequencyFieldShow = data.reportRunFrequency === 5;
            });
           
            scope.reportRunFrequencySelected = function(id) {
              scope.customReportRunFrequencyFieldShow = id === 5;
            };

           scope.submit = function () {
        	   
        	   //this.formData.isActive=this.formData.isActive ? 1 : 0;
        	  // alert(this.formData.email); 
        	   resourceFactory.adHocQueryResource.update({'adHocId': scope.adHocId}, this.formData, function (data) {
                    
                	location.path('/viewadhocquery/' + data.resourceId);
                });
            };
        }
