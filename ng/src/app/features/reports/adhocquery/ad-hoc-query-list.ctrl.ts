// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/adhocquery/AdHocQueryListController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../../products/legacy-screen';

export const AdHocQueryListControllerDeps = ["$scope","ResourceFactory","$location"];
export function AdHocQueryListController(scope, resourceFactory, location) {
            scope.adhocquerys = [];

            scope.routeTo = function (id) {
                location.path('/viewadhocquery/' + id);
            };
            
            resourceFactory.adHocQueryResource.getAllAdHocQuery(function (data) {
                scope.adhocquerys = data;

                for (var j = 0; j < data.length; j+= 1) {
                    var d = data[j];
                    for (var i = 0; i < d.reportRunFrequencies.length; i+= 1) {
                        if (d.reportRunFrequency === d.reportRunFrequencies[i].id) {
                            d.reportRunFrequency = d.reportRunFrequencies[i].code;
                            break;
                        }
                    }
                }
            });
        }
