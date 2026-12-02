// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/main/SearchController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../../products/legacy-screen';

export const SearchControllerDeps = ["$scope","$routeParams","ResourceFactory"];
export function SearchController(scope, routeParams, resourceFactory) {

            scope.searchResults = [];
            if (routeParams.query == 'undefined') {
                routeParams.query = '';
            }
            resourceFactory.globalSearch.search({query: routeParams.query, resource: routeParams.resource, exactMatch: routeParams.exactMatch}, function (data) {
                if (data.length > 200) {
                    scope.searchResults = data.slice(0, 201);
                    scope.showMsg = true;
                } else {
                    scope.searchResults = data;
                }
                ;

                if (scope.searchResults.length <= 0) {
                    scope.flag = true;
                }
            });
            scope.getClientDetails = function (clientId) {

                scope.selected = clientId;
                resourceFactory.clientResource.get({clientId: clientId}, function (data) {
                    scope.group = '';
                    scope.client = data;
                    scope.center = '';
                });
                resourceFactory.clientAccountResource.get({clientId: clientId}, function (data) {
                    scope.clientAccounts = data;
                });
            };

           scope.getGroupDetails = function (groupId) {

                scope.selected = groupId;

                resourceFactory.groupResource.get({groupId: groupId}, function (data) {
                    scope.client = '';
                    scope.center = '';
                    scope.group = data;
                });
                resourceFactory.groupAccountResource.get({groupId: groupId}, function (data) {
                    scope.groupAccounts = data;
                });
            };

            scope.getCenterDetails = function (centerId) {

                scope.selected = centerId;

                resourceFactory.centerResource.get({centerId: centerId, associations: 'groupMembers'}, function (data) {
                    scope.client = '';
                    scope.group = '';
                    scope.center = data;
                });
                resourceFactory.centerAccountResource.get({centerId: centerId}, function (data) {
                    scope.centerAccounts = data;
                });
            };

        }
