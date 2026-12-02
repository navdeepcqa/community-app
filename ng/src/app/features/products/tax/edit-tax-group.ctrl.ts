// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/product/tax/EditTaxGroupController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../legacy-screen';

export const EditTaxGroupControllerDeps = ["$scope","ResourceFactory","$routeParams","$location","dateFilter"];
export function EditTaxGroupController(scope, resourceFactory, routeParams, location, dateFilter) {

            scope.taxComponents = [];
            scope.restrictDate = new Date('2025-06-22');
            scope.formData = {};

            resourceFactory.taxgroup.get({taxGroupId: routeParams.taxGroupId, template: 'true'}, function (data) {
                scope.data = data;
                scope.createTaxComponents();
                scope.formData = {
                    name: scope.data.name
                }
            });

            scope.createTaxComponents = function () {
                _.each(scope.data.taxAssociations, function (taxMapping) {
                    var taxComponentDetail = {};
                    taxComponentDetail.id = taxMapping.id;
                    taxComponentDetail.name = taxMapping.taxComponent.name;
                    taxComponentDetail.taxComponentId = taxMapping.taxComponent.id;
                    taxComponentDetail.date = new Date(taxMapping.startDate);
                    if (taxMapping.endDate) {
                        taxComponentDetail.endDate = new Date(taxMapping.endDate);
                        taxComponentDetail.canModify = false;
                    } else {
                        taxComponentDetail.canModify = true;
                    }
                    taxComponentDetail.new = false;

                    scope.taxComponents.push(taxComponentDetail);
                });
            }

            scope.addTaxComponent = function () {
                var taxComponent = {
                    date: new Date(),
                    new: true
                };
                scope.taxComponents.push(taxComponent);
            }

            scope.deleteTaxComponent = function (index) {
                scope.taxComponents.splice(index, 1);
            }

            scope.copyForSubmit = function () {
                scope.formData.taxComponents = [];
                _.each(scope.taxComponents, function (taxcomponent) {
                    var taxComponentDetail = {};
                    taxComponentDetail.id = taxcomponent.id;
                    taxComponentDetail.taxComponentId = taxcomponent.taxComponentId;
                    if (taxcomponent.new) {
                        taxComponentDetail.startDate = dateFilter(taxcomponent.date, scope.df);
                    } else {
                        taxComponentDetail.endDate = dateFilter(taxcomponent.endDate, scope.df);
                    }

                    scope.formData.taxComponents.push(taxComponentDetail);
                });
            }


            scope.submit = function () {
                this.formData.locale = scope.optlang.code;
                scope.copyForSubmit();
                this.formData.dateFormat = scope.df;
                resourceFactory.taxgroup.put({taxGroupId: routeParams.taxGroupId}, this.formData, function (data) {
                    location.path('/viewtaxgroup/' + data.resourceId);
                });
            };
        }
