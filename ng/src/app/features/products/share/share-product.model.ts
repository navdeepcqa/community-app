import {
  AccountName,
  AccountingMappingOptions,
  ApiDate,
  ChargeSummary,
  CurrencyOption,
  EnumOption,
  FormValue,
} from '../common/product-http';

export interface MarketPricePeriod {
  id?: number;
  fromDate?: ApiDate | Date | string;
  shareValue?: FormValue;
  locale?: string;
  dateFormat?: string;
}

/** `GET /products/share/template`. */
export interface ShareProductTemplate {
  currencyOptions?: CurrencyOption[];
  minimumActivePeriodFrequencyTypeOptions?: EnumOption[];
  lockinPeriodFrequencyTypeOptions?: EnumOption[];
  chargeOptions?: ChargeSummary[];
  accountingMappingOptions?: AccountingMappingOptions;
}

/** `GET /products/share/:id` (with `template=true` it also carries the template options). */
export interface ShareProduct extends ShareProductTemplate {
  id: number;
  name?: string;
  shortName?: string;
  description?: string;
  currency?: CurrencyOption;
  totalShares?: number;
  totalSharesIssued?: number;
  unitPrice?: number;
  shareCapital?: number;
  minimumShares?: number;
  nominalShares?: number;
  maximumShares?: number;
  minimumActivePeriod?: number;
  minimumActivePeriodForDividendsTypeEnum?: EnumOption;
  lockinPeriod?: number;
  lockPeriodTypeEnum?: EnumOption;
  allowDividendCalculationForInactiveClients?: boolean;
  marketPrice?: MarketPricePeriod[];
  charges?: ChargeSummary[];
  accountingRule?: EnumOption;
  accountingMappings?: {
    shareReferenceId?: AccountName;
    shareSuspenseId?: AccountName;
    shareEquityId?: AccountName;
    incomeFromFeeAccountId?: AccountName;
  };
}

/** Request body of share product create/update (the wizard / edit form). */
export interface ShareProductForm {
  name?: FormValue;
  shortName?: FormValue;
  description?: FormValue;
  currencyCode?: FormValue;
  digitsAfterDecimal?: FormValue;
  inMultiplesOf?: FormValue;
  totalShares?: FormValue;
  sharesIssued?: FormValue;
  unitPrice?: FormValue;
  shareCapital?: FormValue;
  minimumShares?: FormValue;
  nominalShares?: FormValue;
  maximumShares?: FormValue;
  minimumActivePeriodForDividends?: FormValue;
  minimumactiveperiodFrequencyType?: FormValue;
  lockinPeriodFrequency?: FormValue;
  lockinPeriodFrequencyType?: FormValue;
  allowDividendCalculationForInactiveClients?: boolean;
  marketPricePeriods: MarketPricePeriod[];
  accountingRule?: FormValue;
  shareReferenceId?: FormValue;
  shareSuspenseId?: FormValue;
  shareEquityId?: FormValue;
  incomeFromFeeAccountId?: FormValue;
  chargesSelected?: { id: number }[];
  locale?: string;
}

/** The create wizard's summary step: the form values plus the names of the chosen options. */
export interface ShareProductPreview extends Omit<ShareProductForm, 'marketPricePeriods'> {
  marketPricePeriods?: MarketPricePeriod[];
  currency?: { name?: string };
  lockinPeriod?: string;
  minimumActivePeriod?: string;
  accountingMappings?: {
    shareReferenceId?: AccountName;
    shareSuspenseId?: AccountName;
    shareEquityId?: AccountName;
    incomeFromFeeAccountId?: AccountName;
  };
}
