// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/client/ViewClientSurveyController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../../products/legacy-screen';

export const ViewClientSurveyControllerDeps = ["$scope","ResourceFactory","$location","$routeParams"];
export function ViewClientSurveyController(scope, resourceFactory, location, routeParams) {
            
            scope.clientId = routeParams.clientId;
            scope.surveys = [];
            resourceFactory.clientSurveyScorecardResource.get({clientId: scope.clientId}, function (data) {
                scope.constructSurvey(data);
            });

            scope.constructSurvey = function(data){
            	for(var i in data){
            		for(var j in data[i].scorecardValues){
            			var survey = {'surveyName':data[i].surveyName,'createdby':data[i].username,'date':data[i].scorecardValues[j].createdOn,'score':data[i].scorecardValues[j].value};
            			scope.surveys.push(survey);
            		}
            	}
            };

            scope.routeTo = function(){
            	location.path('/survey/'+scope.clientId);
            };

        }
