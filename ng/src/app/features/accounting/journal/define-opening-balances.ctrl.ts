// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/accounting/DefineOpeningBalancesController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../../products/legacy-screen';

export const DefineOpeningBalancesControllerDeps = ["$scope","ResourceFactory","$location","$translate","$routeParams","dateFilter"];
export function DefineOpeningBalancesController(scope, resourceFactory, location, translate, routeParams, dateFilter) {
            scope.first = {};
            scope.formData = {};
            scope.first.date = new Date();
            scope.accountClosures = [];
            scope.restrictDate = new Date();
            scope.totalDebitAmount = 0;
            scope.totalCreditAmount = 0;

            resourceFactory.officeResource.getAllOffices(function (data) {
                scope.offices = data;
            });

            resourceFactory.currencyConfigResource.get({fields: 'selectedCurrencyOptions'}, function (data) {
                scope.currencyOptions = data.selectedCurrencyOptions;
                scope.formData.currencyCode = scope.currencyOptions[0].code;
            });

            scope.submit = function () {
                var reqDate = dateFilter(scope.first.date, scope.df);
                this.formData.locale = scope.optlang.code;
                this.formData.dateFormat = scope.df;
                this.formData.transactionDate = reqDate;
                this.formData.currencyCode = scope.formData.currencyCode;
                this.formData.credits = [];
                this.formData.debits = [];
                scope.errorDetails = [];
                var noErrors = true;
                for (var i in scope.allGls) {
                    if (scope.allGls[i].credit && scope.allGls[i].credit != "" && scope.allGls[i].debit && scope.allGls[i].debit != "") {
                        if(noErrors){
                            noErrors = false;
                            var errorObj = new Object();
                            errorObj.code = 'error.msg.accounting.defining.openingbalance.both.credit.debits.are.passed';
                            scope.errorDetails.push([errorObj]);
                        }
                    } else if (scope.allGls[i].debit && scope.allGls[i].debit != "") {
                        this.formData.debits.push({"glAccountId":scope.allGls[i].glAccountId, "amount":scope.allGls[i].debit});
                    } else if (scope.allGls[i].credit && scope.allGls[i].credit) {
                        this.formData.credits.push({"glAccountId":scope.allGls[i].glAccountId, "amount":scope.allGls[i].credit});
                    }
                }
                if(noErrors){
                    delete scope.errorDetails;
                    resourceFactory.journalEntriesResource.save({command:"defineOpeningBalance"}, this.formData, function (data) {
                        location.path('/viewtransactions/' + data.transactionId);
                    });
                }
            }

            scope.keyPress = function(){
                this.formData.credits = [];
                this.formData.debits = [];
                scope.totalDebitAmount = 0;
                scope.totalCreditAmount = 0;

                for(var l in scope.allGls) {
                    if (scope.allGls[l].debit != null && scope.allGls[l].debit != "") {
                        scope.totalDebitAmount += parseFloat(scope.allGls[l].debit);
                    }
                    if(scope.allGls[l].credit != null && scope.allGls[l].credit != ""){
                        scope.totalCreditAmount += parseFloat(scope.allGls[l].credit)
                    }
                }

            };

            scope.updateDebitCreditAmounts = function (gl) {
                if (gl.amount) {
                    if (gl.entryType) {
                        if (gl.entryType.value == "DEBIT") {
                            gl.debit = gl.amount;
                        } else if (gl.entryType.value == "CREDIT") {
                            gl.credit = gl.amount;
                        }
                    }
                }
            }

            scope.mergeAllGLs = function () {
                scope.allGls = [];
                scope.debitTotal = 0;

                (scope.data.assetAccountOpeningBalances || []).forEach(function(gl){
                    scope.updateDebitCreditAmounts(gl);
                    scope.allGls.push(gl);
                });

                (scope.data.liabityAccountOpeningBalances || []).forEach(function(gl){
                    scope.updateDebitCreditAmounts(gl);
                    scope.allGls.push(gl);
                });

                (scope.data.equityAccountOpeningBalances || []).forEach(function(gl){
                    scope.updateDebitCreditAmounts(gl);
                    scope.allGls.push(gl);
                });

                (scope.data.incomeAccountOpeningBalances || []).forEach(function(gl){
                    scope.updateDebitCreditAmounts(gl);
                    scope.allGls.push(gl);
                });

                (scope.data.expenseAccountOpeningBalances || []).forEach(function(gl){
                    scope.updateDebitCreditAmounts(gl);
                    scope.allGls.push(gl);
                });

            }

            scope.retrieveOpeningBalances = function (officeId, currencyCode) {
                resourceFactory.officeOpeningResource.get({officeId: officeId, currencyCode: currencyCode}, function (data) {
                    scope.data = data;
                    scope.mergeAllGLs();
                });
            }
        }
