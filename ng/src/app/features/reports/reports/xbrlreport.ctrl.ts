// @ts-nocheck
/* eslint-disable */
// Ported from app/scripts/controllers/reports/XBRLReportController.js: the legacy controller body, unchanged except that
// dialog controllers are annotated (names survive minification). It runs with the screen component as `$scope`
// (see legacy-screen.ts).
import { annotate } from '../../products/legacy-screen';

export const XBRLReportControllerDeps = ["$scope","ResourceFactory","$location","$rootScope"];
export function XBRLReportController(scope, resourceFactory, location, $rootScope) {
            var filename; // legacy implicit globals

            scope.xmlData = $rootScope.xmlData;
            var html = "<table width='100%' border='1'><tr><th>Title</th><th>Dimension</th><th>Value</th></tr>";
            $(scope.xmlData).find("*[contextRef]").each(function (i) {
                var contextId = $(this).attr("contextRef");
                var context = $(scope.xmlData).find("#" + contextId).find("scenario").text();
                html += '<tr>';
                html += '<td>' + this.tagName + '</td>';
                html += '<td>' + context + '</td>';
                var inputId = this.tagName + "|" + contextId;
                html += '<td><input type="text" class="report" id="' + inputId + '" value="' + $(this).text() + '" ></td>';
                html += '</tr>';
            });
            $("#xbrlreport").html(html);

            scope.saveReport = function () {
                var string = (new XMLSerializer()).serializeToString(scope.xmlData);
                window.location.href = 'data:Application/octet-stream;Content-Disposition:attachment;filename=file.xml,' + escape(string);
            };


        }
