import { Directive, inject } from '@angular/core';
import { REPORT_IMPORTS } from '../reports-ui';
import { ReportsNavigation } from '../reports-common';
import { Survey, SurveyQuestion, SurveysApi } from './surveys.api';

export const SURVEY_IMPORTS = REPORT_IMPORTS;

/**
 * What ManageSurveysController (create) and EditSurveyController share: the "Proceed" check, question/option rows
 * and the sequence numbers set before saving.
 */
@Directive()
export abstract class SurveyFormBase {
  protected readonly api = inject(SurveysApi);
  protected readonly nav = inject(ReportsNavigation);

  formData: Survey = { questionDatas: [] };
  showQuestions = false;

  showQuestionsForm(): void {
    const f = this.formData;
    if (f.key != undefined && f.key.length > 0 && f.name != undefined && f.name.length > 0 && f.countryCode != undefined && f.countryCode.length > 0) {
      this.showQuestions = true;
      if (f.questionDatas == undefined || f.questionDatas.length == 0) {
        this.showQuestionForm();
      }
    }
  }

  showQuestionForm(): void {
    this.formData.questionDatas.push({ responseDatas: [{}] });
  }

  showOptionForm(question: SurveyQuestion): void {
    if (question.responseDatas == undefined) {
      question.responseDatas = [];
    }
    question.responseDatas.push({});
  }

  deleteOption(question: SurveyQuestion, index: number): void {
    question.responseDatas.splice(index, 1);
  }

  deleteQuestion(index: number): void {
    this.formData.questionDatas.splice(index, 1);
  }

  updateSequenceNumber(): void {
    const questions = this.formData.questionDatas;
    if (questions != undefined && questions.length > 0) {
      questions.forEach((q, i) => {
        q.sequenceNo = i + 1;
        (q.responseDatas ?? []).forEach((r, j) => (r.sequenceNo = j + 1));
      });
    }
  }
}
