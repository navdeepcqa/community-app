/** The standing instruction create/edit form (request body of `POST/PUT /standinginstructions`). */
export interface StandingInstructionForm {
  fromOfficeId?: number;
  fromClientId?: number;
  fromAccountType?: number;
  fromAccountId?: number;
  name?: string;
  transferType?: number;
  toOfficeId?: number | null;
  toClientId?: number | null;
  toAccountType?: number;
  toAccountId?: number;
  priority?: number;
  status?: number;
  instructionType?: number;
  amount?: number | string;
  transferAmount?: number;
  validFrom?: Date | string | number[];
  validTill?: Date | string | number[];
  recurrenceType?: number;
  recurrenceFrequency?: number;
  recurrenceInterval?: number | string;
  recurrenceOnMonthDay?: string;
  monthDayFormat?: string;
  locale?: string;
  dateFormat?: string;
}
