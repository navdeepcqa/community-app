// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/product/tax/CreateTaxGroupController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../legacy-screen';

export const CreateTaxGroupControllerDeps = ["$scope","ResourceFactory","$location","dateFilter"];
export function CreateTaxGroupController(scope, resourceFactory, location, dateFilter) {
            scope.taxComponents = [];
            scope.restrictDate = new Date('2025-06-22');
            scope.formData = {};
            scope.tempAccounts = [];
            resourceFactory.taxgrouptemplate.get(function (data) {
                scope.data = data;
            });

            scope.addTaxComponent = function () {
                var taxComponent = {
                    date: new Date()
                };
                scope.taxComponents.push(taxComponent);
            }

            scope.deleteTaxComponent = function (index) {
                scope.taxComponents.splice(index, 1);
            }

            scope.copyForSubmit = function(){
                scope.formData.taxComponents = [];
                    _.each(scope.taxComponents, function (taxcomponent) {
                        var taxComponentDetail = {};
                        taxComponentDetail.taxComponentId = taxcomponent.taxComponentId;
                        taxComponentDetail.startDate =  dateFilter(taxcomponent.date, scope.df);
                        scope.formData.taxComponents.push(taxComponentDetail);
                    });
            }

            scope.submit = function () {
                this.formData.locale = scope.optlang.code;
                scope.copyForSubmit();
                this.formData.dateFormat = scope.df;
                resourceFactory.taxgroup.save(this.formData, function (data) {
                    location.path('/viewtaxgroup/' + data.resourceId);
                });
            };
        }
