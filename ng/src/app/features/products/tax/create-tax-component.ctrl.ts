// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/product/tax/CreateTaxComponentController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../legacy-screen';

export const CreateTaxComponentControllerDeps = ["$scope","ResourceFactory","$location","dateFilter"];
export function CreateTaxComponentController(scope, resourceFactory, location, dateFilter) {
            scope.debitaccounts = [];
            scope.creditaccounts = [];
            scope.start = {};
            scope.start.date = new Date();
            scope.restrictDate = new Date('2025-06-22');
            scope.formData = {};
            scope.tempAccounts = [];
            resourceFactory.taxcomponenttemplate.get(function (data) {
                scope.data = data;
                scope.accounts = data.glAccountOptions;
            });

            scope.populateDebitAccount = function(){
                scope.populateAccounts(scope.formData.debitAccountType);
                scope.debitaccounts = scope.tempAccounts;
                scope.debitAcountId = null;
            };

            scope.populateCreditAccount = function(){
                scope.populateAccounts(scope.formData.creditAccountType);
                scope.creditaccounts = scope.tempAccounts;
                scope.creditAcountId = null;
            };

            scope.populateAccounts = function(selectedOption){

                switch(selectedOption) {
                    case 1:
                        scope.tempAccounts = scope.accounts.assetAccountOptions;
                        break;
                    case 2:
                        scope.tempAccounts = scope.accounts.liabilityAccountOptions;
                        break;
                    case 3:
                        scope.tempAccounts = scope.accounts.equityAccountOptions;
                        break;
                    case 4:
                        scope.tempAccounts = scope.accounts.incomeAccountOptions;
                        break;
                    case 5:
                        scope.tempAccounts = scope.accounts.expenseAccountOptions;
                        break;
                    default:
                    break;
                }
            };

            scope.submit = function () {
                this.formData.locale = scope.optlang.code;
                var reqDate = dateFilter(scope.start.date, scope.df);
                this.formData.dateFormat = scope.df;
                this.formData.startDate = reqDate;
                resourceFactory.taxcomponent.save(this.formData, function (data) {
                    location.path('/viewtaxcomponent/' + data.resourceId);
                });
            };
        }
