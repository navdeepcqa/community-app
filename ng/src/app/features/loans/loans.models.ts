/**
 * Fineract API data used by the loan screens. Fineract dates are `[yyyy, M, d]` arrays (passed straight to
 * `new Date(...)`/the date filters, as the legacy screens did). Only the fields the screens read are declared.
 */
export type FineractDate = number[] | string;

/**
 * `new Date(value)` exactly as the legacy screens called it on API dates: an `[yyyy, M, d]` array becomes the string
 * "yyyy,M,d", which the browser parses as a local date.
 */
export function toDate(value: FineractDate | Date | number | null | undefined): Date {
  return new Date(value as unknown as string);
}

/** `{id, code, value}` enum data (status, frequency types, …). */
export interface EnumOption {
  id?: number;
  code?: string;
  value?: string;
  name?: string;
}

/** Plain `{id, name}` option (products, offices, staff, funds, …). */
export interface NamedOption {
  id: number;
  name?: string;
  displayName?: string;
  [extra: string]: unknown;
}

/** Response of a Fineract command (create/update/action). */
export interface CommandResult {
  resourceId?: number;
  loanId?: number;
  clientId?: number;
  groupId?: number;
  officeId?: number;
  changes?: Record<string, unknown>;
  transactionId?: string;
}

export interface Currency {
  code?: string;
  name?: string;
  decimalPlaces?: number;
  displaySymbol?: string;
  displayLabel?: string;
}

export interface DisbursementDetail {
  id?: number;
  principal?: number;
  expectedDisbursementDate?: FineractDate | Date | string;
  actualDisbursementDate?: FineractDate | null;
  loanChargeId?: number;
  netDisbursalAmount?: number;
}

export interface LoanTimeline {
  submittedOnDate?: FineractDate;
  expectedDisbursementDate?: FineractDate;
  actualDisbursementDate?: FineractDate;
  approvedOnDate?: FineractDate;
  closedOnDate?: FineractDate;
  [extra: string]: unknown;
}

/** One charge of a loan (`GET loans/:id/charges/:chargeId`, and the `charges` of a loan). */
export interface LoanCharge {
  id?: number | null;
  chargeId?: number;
  name?: string;
  amount?: number;
  amountOrPercentage?: number;
  dueDate?: FineractDate | Date | null;
  paid?: boolean;
  waived?: boolean;
  actionFlag?: boolean;
  chargeTimeType?: EnumOption;
  chargeCalculationType?: EnumOption;
  installmentChargeData?: { installmentNumber: number; dueDate?: FineractDate; amount?: number; [extra: string]: unknown }[];
  [extra: string]: unknown;
}

export interface LoanTransaction {
  id?: number;
  type?: EnumOption & Record<string, unknown>;
  date?: FineractDate | Date;
  amount?: number;
  paymentTypeOptions?: NamedOption[];
  paymentDetailData?: {
    paymentType?: NamedOption;
    accountNumber?: string;
    checkNumber?: string;
    routingCode?: string;
    receiptNumber?: string;
    bankNumber?: string;
  };
  [extra: string]: unknown;
}

/** `GET loans/:id/transactions/template?command=…`. */
export interface LoanTransactionTemplate {
  amount?: number;
  date?: FineractDate;
  paymentTypeOptions?: NamedOption[];
  fixedEmiAmount?: number;
  principalPortion?: number;
  interestPortion?: number;
  feeChargesPortion?: number;
  penaltyChargesPortion?: number;
  unrecognizedIncomePortion?: number;
  foreClosureChargesPortion?: number;
  [extra: string]: unknown;
}

export interface LoanCollateralItem {
  id?: number;
  clientCollateralId?: number;
  quantity?: number;
  [extra: string]: unknown;
}

/**
 * A loan account (`GET loans/:id` with associations) or the loan application template (`GET loans/template`). Both
 * carry many product-defined, optional sections; the screens read the fields below.
 */
export interface LoanAccount {
  id?: number;
  accountNo?: string;
  externalId?: string;
  status?: EnumOption & Record<string, unknown>;
  clientId?: number | string;
  clientName?: string;
  group?: { id?: number; name?: string; [extra: string]: unknown };
  loanProductId?: number;
  loanProductName?: string;
  loanOfficerId?: number;
  loanOfficerName?: string;
  loanPurposeId?: number;
  fundId?: number;
  principal?: number;
  approvedPrincipal?: number;
  currency?: Currency;
  timeline?: LoanTimeline;
  charges?: LoanCharge[];
  collateral?: LoanCollateralItem[];
  transactions?: (LoanTransaction & Record<string, unknown>)[];
  disbursementDetails?: DisbursementDetail[];
  repaymentSchedule?: LoanSchedule;
  guarantors?: Guarantor[];
  rates?: LoanRate[];
  recalculateInterest?: boolean;
  isVariableInstallmentsAllowed?: boolean;
  termFrequency?: number;
  numberOfRepayments?: number;
  repaymentEvery?: number;
  interestRatePerPeriod?: number;
  fixedPrincipalPercentagePerInstallment?: number;
  isEqualAmortization?: boolean;
  allowPartialPeriodInterestCalcualtion?: boolean;
  inArrearsTolerance?: number;
  graceOnPrincipalPayment?: number;
  graceOnInterestPayment?: number;
  graceOnArrearsAgeing?: number;
  graceOnInterestCharged?: number;
  transactionProcessingStrategyId?: number;
  fixedEmiAmount?: number;
  maxOutstandingLoanBalance?: number;
  isInterestRecalculationEnabled?: boolean;
  isLoanProductLinkedToFloatingRate?: boolean;
  multiDisburseLoan?: boolean;
  syncDisbursementWithMeeting?: boolean;
  createStandingInstructionAtDisbursement?: boolean;
  isTopup?: boolean;
  closureLoanId?: number;
  meeting?: Record<string, unknown>;
  linkedAccount?: NamedOption;
  interestRateDifferential?: number;
  isFloatingInterestRate?: boolean;
  interestChargedFromDate?: FineractDate;
  expectedFirstRepaymentOnDate?: FineractDate;
  termPeriodFrequencyType?: EnumOption;
  repaymentFrequencyType?: EnumOption;
  repaymentFrequencyNthDayType?: EnumOption | null;
  repaymentFrequencyDayOfWeekType?: EnumOption | null;
  interestRateFrequencyType?: EnumOption;
  amortizationType?: EnumOption;
  interestType?: EnumOption;
  interestCalculationPeriodType?: EnumOption;
  [extra: string]: unknown;
}

export interface LoanRate {
  id: number;
  name?: string;
  percentage: number;
  [extra: string]: unknown;
}

/** `GET loans/template` / `GET loans/:id?template=true`: the loan account fields plus the form options. */
export interface LoanTemplate extends LoanAccount {
  productOptions?: NamedOption[];
  isRatesEnabled?: boolean;
  approvalAmount?: number;
  datatables?: LoanDataTable[];
  loanCollateralOptions?: NamedOption[];
  fundOptions?: NamedOption[];
  loanPurposeOptions?: NamedOption[];
  loanOfficerOptions?: NamedOption[];
  calendarOptions?: { id: number; [extra: string]: unknown }[];
  transactionProcessingStrategyOptions?: NamedOption[];
  product?: { rates?: LoanRate[]; [extra: string]: unknown };
  interestRecalculationData?: { recalculationRestFrequencyDate?: FineractDate; recalculationCompoundingFrequencyDate?: FineractDate; [extra: string]: unknown };
}

/** An entity data table attached to the loan application template (`datatables` of GET loans/template). */
export interface LoanDataTable {
  registeredTableName: string;
  columnHeaderData: DataTableColumn[];
  [extra: string]: unknown;
}

export interface DataTableColumn {
  columnName: string;
  columnDisplayType?: string;
  columnCode?: string;
  columnValues?: { id: number; value: string }[];
  [extra: string]: unknown;
}

/** Repayment schedule (calculateLoanSchedule, reschedule preview, `repaymentSchedule` of a loan). */
export interface LoanSchedule {
  periods?: SchedulePeriod[];
  totalWaived?: number;
  currency?: Currency;
  [extra: string]: unknown;
}

export interface LoanNote {
  id?: number;
  note?: string;
  createdByUsername?: string;
  createdOn?: Date | FineractDate | number;
}

export interface ChargeTemplate {
  id?: number | null;
  chargeId?: number;
  amount?: number;
  amountOrPercentage?: number;
  [extra: string]: unknown;
}

export interface LoanChargeOption extends ChargeTemplate {
  name?: string;
  chargeTimeType?: EnumOption;
  chargeCalculationType?: EnumOption;
  currency?: Currency;
}

export interface LoanChargeTemplateData {
  chargeOptions?: LoanChargeOption[];
}

export interface ClientCollateralOption {
  collateralId: number;
  name?: string;
  quantity?: number;
  basePrice?: number;
  pctToBase?: number;
  [extra: string]: unknown;
}

export interface LoanCollateralTemplate {
  allowedCollateralTypes?: NamedOption[];
}

export interface LoanCollateral {
  id?: number;
  [extra: string]: unknown;
}

export interface Guarantor {
  id?: number;
  guarantorFundingDetails?: Record<string, unknown>[];
  [extra: string]: unknown;
}

export interface GuarantorTemplate extends Guarantor {
  guarantorTypeOptions?: NamedOption[];
  firstname?: string;
  lastname?: string;
  city?: string;
  zip?: string;
  mobileNumber?: string;
  housePhoneNumber?: string;
  addressLine1?: string;
  addressLine2?: string;
  clientRelationshipType?: NamedOption;
  dob?: FineractDate;
}

export interface GuarantorAccountTemplate {
  accountLinkingOptions?: NamedOption[];
}

export interface GlimChildLoan {
  parentAccountNo?: string;
  clientName?: string;
  childLoanId?: number;
  childLoanAccountNo?: string;
  childPrincipalAmount?: number | string;
  [extra: string]: unknown;
}

export interface GlimGroupAccount {
  glimId?: number;
  loanStatus?: string;
  childGLIMAccounts?: (LoanAccount & { productName?: string })[];
  [extra: string]: unknown;
}

export interface GsimAccount {
  id?: number;
  accountNumber?: string;
  [extra: string]: unknown;
}

/** One request of `POST /batches`. */
export interface BatchRequest {
  /** The JLG screen sends the `for…in` index (a string), as the legacy controller did. */
  requestId: number | string;
  relativeUrl: string;
  method: string;
  reference?: number;
  body: string;
}

export interface BatchResponse {
  requestId?: number;
  statusCode?: number;
  body?: string;
  [extra: string]: unknown;
}

export interface RescheduleRequest {
  rescheduleFromDate?: FineractDate;
  timeline?: { submittedOnDate?: FineractDate; [extra: string]: unknown };
  loanTermVariationsData?: { termType: EnumOption; dateValue?: FineractDate; decimalValue?: number }[];
  [extra: string]: unknown;
}

export interface RescheduleTemplate {
  rescheduleReasons?: NamedOption[];
  length?: number;
}

export interface DataTableInfo {
  registeredTableName: string;
  [extra: string]: unknown;
}

/** `GET datatables/:name/:entityId?genericResultSet=true`. */
export interface DataTableDetails {
  columnHeaders: DataTableColumn[];
  data: { row: unknown[] }[];
  registeredTableName?: string;
  isData?: boolean;
  isMultirow?: boolean;
  noData?: boolean;
}

export interface EntityDatatableCheck {
  entity?: string;
  status?: EnumOption;
  productId?: number;
  datatableName?: string;
}

export interface EntityDatatableCheckPage {
  pageItems?: EntityDatatableCheck[];
}

export interface LoanDocument {
  id?: number;
  parentEntityId?: number;
  fileName?: string;
  type?: string;
  docUrl?: string;
  fileIsImage?: boolean;
  [extra: string]: unknown;
}

export interface StandingInstructionTemplate {
  [extra: string]: unknown;
}

export interface StandingInstructionPage {
  pageItems: Record<string, unknown>[];
  totalFilteredRecords?: number;
}

export interface CreditBureauProductConfig {
  organisationCreditBureauId?: number;
  alias?: string;
  loanProductId?: number;
  loanProductName?: string;
  isActive?: boolean;
  isCreditCheckMandatory?: boolean;
  creditbureauSummary?: string;
  [extra: string]: unknown;
}

/** Context of a confirmation dialog template (`<ng-template #tpl let-m>`: `m.delete()`, `m.cancel()`). */
export interface DialogContext {
  $implicit: { delete?: () => void; cancel: () => void };
}

/** `GET loans/:loanId/collaterals/:id?template=true`. */
export interface LoanCollateralDetails {
  type?: NamedOption;
  value?: number;
  description?: string;
  allowedCollateralTypes?: NamedOption[];
}

/** The guarantor form (existing client or external person). */
export interface GuarantorForm {
  officeId?: number;
  relationship?: number;
  relationshipType?: number;
  savingsId?: number;
  amount?: number;
  firstname?: string;
  lastname?: string;
  city?: string;
  zip?: string;
  mobile?: string;
  residence?: string;
  addressLine1?: string;
  addressLine2?: string;
}

/** The reschedule request form. */
export interface RescheduleForm {
  submittedOnDate?: Date | string;
  rescheduleReasonId?: number;
  rescheduleFromDate?: Date | string;
  adjustedDueDate?: Date | string;
  endDate?: Date | string;
  graceOnPrincipal?: number;
  graceOnInterest?: number;
  extraTerms?: number;
  newInterestRate?: number;
  emi?: number;
  recalculateInterest?: boolean;
  loanId?: string;
  dateFormat?: string;
  locale?: string;
  rescheduleReasonComment?: string;
  newFixedPrincipalPercentagePerInstallment?: number;
}

/** A reschedule request plus the display fields the view adds (legacy `data.adjustedDueDate = …`). */
export interface RescheduleRequestView extends RescheduleRequest {
  adjustedDueDate?: string;
  graceOnPrincipal?: number;
  graceOnInterest?: number;
  extraTerms?: number;
  interestRate?: number;
  newFixedPrincipalPercentagePerInstallment?: number;
  emichange?: { emi?: number; instDate?: string }[];
}

/** Action buttons of a loan page (`singlebuttons` shown as buttons, `options` in the "More" menu). */
export interface LoanButton {
  name: string;
  icon?: string;
  taskPermissionName: string;
}
export interface LoanButtons {
  singlebuttons?: LoanButton[];
  options?: LoanButton[];
}

/** `GET loans/:id/transactions/:id` as the transaction page shows it. */
export interface LoanTransactionDetails extends LoanTransaction {
  accountId?: string;
  principalPortion: number;
  interestPortion: number;
  penaltyChargesPortion: number;
  loanChargePaidByList?: { name: string; amount: number }[];
}

/** One row of the transaction page's breakdown table. */
export interface TransactionDetailRow {
  description: string;
  containsAmount: boolean;
  boldTitle: boolean;
  align?: string;
  isTotal?: boolean;
  amount?: string;
}

/** A repayment schedule period as the adjust-schedule screen edits it. */
export interface SchedulePeriod {
  period?: number;
  dueDate?: Date | FineractDate | string;
  principalDue?: number;
  totalInstallmentAmountForPeriod?: number;
  originalDueDate?: Date;
  oroginalPrincipalDue?: number;
  originaltotalInstallmentAmountForPeriod?: number;
  formattedDueDate?: string;
  [extra: string]: unknown;
}

/** One entry of `exceptions.modifiedinstallments` (and the screen's own bookkeeping copy). */
export interface InstallmentChange {
  dueDate?: string | Date;
  modifiedDueDate?: string | Date;
  principal?: number;
  installmentAmount?: number;
  oroginalPrincipalDue?: number;
  originaltotalInstallmentAmountForPeriod?: number;
}

/** `POST loans/:id/guarantors` body (keys in the order the legacy controller set them). */
export interface GuarantorBody {
  guarantorTypeId?: number;
  locale?: string;
  clientRelationshipTypeId?: number;
  entityId?: number;
  savingsId?: number;
  amount?: number;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  dob?: string | Date;
  zip?: string;
  dateFormat?: string;
  firstname?: string;
  lastname?: string;
  mobileNumber?: string;
  housePhoneNumber?: string;
}

/**
 * Fineract data whose shape is defined at run time by the loan product or a data table definition (product
 * templates' nested sections, data table rows keyed by column name). Kept dynamic on purpose.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type DynamicJson = any;

/** Entity data table entries of a form: one `{registeredTableName, data: {column: value}}` per table. */
export interface DataTableEntry {
  registeredTableName?: string;
  data: Record<string, DynamicJson>;
}

/** A product charge applied to a JLG/GLIM member (can be removed per member). */
export interface JlgCharge {
  id?: number;
  amount?: number;
  isDeleted?: boolean;
  chargeTimeType?: EnumOption;
  [extra: string]: unknown;
}

/** A group member on the JLG/GLIM application screens. */
export interface JlgClient {
  id?: number;
  displayName?: string;
  principal?: number;
  loanPurposeId?: number;
  isSelected?: boolean;
  charges?: JlgCharge[];
  [extra: string]: unknown;
}

export interface JlgGroup {
  id?: string;
  name?: string;
  selectedclients: JlgClient[];
  clients?: JlgClient[];
}

/** The loan application form (new / edit loan, GLIM application): the request body of `POST/PUT loans`. */
export interface LoanApplicationForm {
  clientId?: string | number;
  groupId?: string | number;
  loanOfficerId?: number;
  loanPurposeId?: number;
  externalId?: string;
  productId?: number;
  fundId?: number;
  principal?: number;
  loanTermFrequency?: number;
  loanTermFrequencyType?: number;
  numberOfRepayments?: number;
  repaymentEvery?: number;
  repaymentFrequencyType?: number;
  repaymentFrequencyNthDayType?: number;
  repaymentFrequencyDayOfWeekType?: number;
  interestRatePerPeriod?: number;
  interestRateFrequencyType?: number;
  amortizationType?: number;
  fixedPrincipalPercentagePerInstallment?: number;
  isEqualAmortization?: boolean;
  interestType?: number;
  interestCalculationPeriodType?: number;
  allowPartialPeriodInterestCalcualtion?: boolean;
  inArrearsTolerance?: number;
  graceOnPrincipalPayment?: number;
  graceOnInterestPayment?: number;
  graceOnArrearsAgeing?: number;
  graceOnInterestCharged?: number;
  transactionProcessingStrategyId?: number;
  fixedEmiAmount?: number;
  maxOutstandingLoanBalance?: number;
  syncRepaymentsWithMeeting?: boolean;
  syncDisbursementWithMeeting?: boolean;
  createStandingInstructionAtDisbursement?: boolean;
  isTopup?: boolean;
  loanIdToClose?: number;
  linkAccountId?: number;
  interestRateDifferential?: number;
  isFloatingInterestRate?: boolean;
  rates?: LoanRate[];
  gsimAccountId?: number | string;
  disbursementData?: DisbursementDetail[];
  datatables?: DataTableEntry[];
  charges?: { id?: number | null; chargeId?: number; amount?: number; dueDate?: string | Date | FineractDate | null }[];
  collateral?: Record<string, unknown>[];
  calendarId?: number;
  submittedOnDate?: Date | string;
  expectedDisbursementDate?: Date | string;
  interestChargedFromDate?: Date | string;
  repaymentsStartingFromDate?: Date | string;
  recalculationRestFrequencyDate?: string | Date;
  recalculationCompoundingFrequencyDate?: string | Date;
  locale?: string;
  dateFormat?: string;
  loanType?: string;
}

/** The date pickers of the loan application form (`date.first` … `date.fourth`). */
export interface LoanFormDates {
  first?: Date;
  second?: Date;
  third?: Date;
  fourth?: Date;
  recalculationRestFrequencyDate?: Date;
  recalculationCompoundingFrequencyDate?: Date;
}

/** A charge in the loan form's charge table. */
export type FormCharge = LoanCharge & ChargeTemplate;

/** A collateral row of the loan form. */
export interface FormCollateral {
  collateralId?: number;
  quantity?: number;
  total?: number;
  totalCollateral?: number;
  type?: unknown;
  value?: unknown;
  description?: unknown;
}

/** What the loan form's "review" step displays (form values plus display names). */
export interface LoanReview extends LoanApplicationForm {
  productName?: string;
  interestValue?: string;
  amortizationValue?: string;
  interestCalculationPeriodValue?: string;
  transactionProcessingStrategyValue?: string;
  loanTermFrequencyValue?: string;
  repaymentFrequencyValue?: string;
  fundName?: string;
  loanOfficerName?: string;
  loanPurposeName?: string;
  linkAccountName?: string;
  loanAccountToClose?: string;
  repaymentFrequencyNthDayValue?: string;
  repaymentFrequencyDayOfWeekValue?: string;
}

/** Date field a loan action edits (`formData[modelName]`). */
export type LoanActionDateField = 'approvedOnDate' | 'rejectedOnDate' | 'withdrawnOnDate' | 'actualDisbursementDate' | 'transactionDate' | 'unassignedDate';

/** A disbursement (tranche) row on the loan action screens. */
export interface TrancheRow {
  id?: number;
  principal?: number;
  expectedDisbursementDate?: Date | string | FineractDate;
  actualDisbursementDate?: FineractDate | null;
  loanChargeId?: number;
}

/** The loan action form: the request body of the loan command / transaction / charge action. */
export interface LoanActionForm {
  approvedOnDate?: Date | string;
  rejectedOnDate?: Date | string;
  withdrawnOnDate?: Date | string;
  actualDisbursementDate?: Date | string;
  transactionDate?: Date | string;
  unassignedDate?: Date | string;
  approvedLoanAmount?: number;
  paymentTypeId?: number;
  transactionAmount?: number;
  fixedEmiAmount?: number;
  accountNumber?: string;
  checkNumber?: string;
  routingCode?: string;
  receiptNumber?: string;
  bankNumber?: string;
  paymentDescription?: string;
  voucherNumber?: string;
  installmentNumber?: number;
  amount?: number;
  dueDate?: Date | string;
  updatedExpectedDisbursementDate?: Date | string;
  updatedPrincipal?: number;
  expectedDisbursementDate?: Date | string;
  disbursementData?: TrancheRow[];
  note?: string;
  locale?: string;
  dateFormat?: string;
  // GLIM
  approvalFormData?: GlimApproval[];
  glimPrincipal?: number;
  formDataArray?: Record<string, unknown>[];
}

/** Query parameters of a loan command (`?command=…`). */
export interface LoanCommandParams {
  command: string;
  loanId?: string;
  transactionId?: string;
  glimId?: string;
  [param: string]: string | undefined;
}

/** A member row of the GLIM approval / disbursal / repayment tables. */
export interface GlimMemberRow {
  parentAccountNo?: string;
  clientName?: string;
  childLoanId?: number;
  childLoanAccountNo?: string;
  approvedLoanAmount?: number;
  transactionAmount?: number;
}

/** One member loan of a GLIM approval (`approvalFormData`). */
export interface GlimApproval {
  loanId?: number;
  approvedOnDate?: string | Date;
  approvedLoanAmount?: number;
  expectedDisbursementDate?: string;
  locale: string;
  dateFormat: string;
}
