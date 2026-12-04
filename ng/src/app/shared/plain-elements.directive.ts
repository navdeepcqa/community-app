import { Directive } from '@angular/core';

/**
 * Elements of the original templates that Angular's DOM schema does not know: the obsolete `<center>`, the `<lable>`
 * typo, `<ng-form>` (an AngularJS form alias), and `<timepicker>`, `<ui-tabset>`, `<tab>`, `<alert>` (UI Bootstrap 0.x
 * names that were never directives in the UI Bootstrap 1.x the original app used). Declared here so templates compile
 * without a schema that ignores unknown elements; they render as the same plain elements as before (test locators keep matching them).
 */
@Directive({ selector: 'center, lable, ng-form, timepicker, ui-tabset, tab, alert', standalone: true })
export class PlainElementsDirective {}
