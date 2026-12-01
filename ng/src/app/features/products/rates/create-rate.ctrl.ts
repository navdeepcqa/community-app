// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/product/CreateRateController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../legacy-screen';

export const CreateRateControllerDeps = ["$scope","ResourceFactory","$location","dateFilter","$translate","webStorage"];
export function CreateRateController(scope, resourceFactory, location, dateFilter, translate, webStorage) {
            scope.template = [];
            scope.formData = {};
            scope.first = {};
            scope.rateError = false;
            scope.translate = translate;
            //Right now only loan is accepted for a rate.
            scope.rateOptions = [{id : "m_loan"}];
            scope.setChoice = function () {
                if (this.formData.active) {
                    scope.choice = 1;
                }
                else if (!this.formData.active) {
                    scope.choice = 0;
                }
            };

            scope.submit = function () {
                this.formData.locale = scope.optlang.code;
                resourceFactory.rateResource.save(this.formData, function (data) {
                    location.path('/rates/');
                },function(error){
                    scope.rateError = true;

                });
            };
        }
