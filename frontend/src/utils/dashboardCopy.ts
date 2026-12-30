import type { Invoice } from '../types/api';
import { plural } from './formatting';
import { fyName } from './fyDateWarning';

/** The line under the dashboard title, up to its Analytics link. The figures ignore the selected financial year. */
export function allDatesCopy(fyLabel?: string): string {
  if (!fyLabel) return 'All dates. For one period, open';
  return `All dates, not only ${fyName(fyLabel)}. For one year, open`;
}

/** The line under the dashboard's Net sales figure, which has no date filter and subtracts credit notes. */
export function netSalesCopy(salesInvoiceCount: number): string {
  return `${plural(salesInvoiceCount, 'sales invoice')}, all dates, less credit notes.`;
}

/** The line under the dashboard's Avg invoice figure, which is worked out before credit notes. */
export function averageInvoiceCopy(salesInvoiceCount: number): string {
  if (salesInvoiceCount === 0) return 'No sales invoices yet.';
  return `Average of ${plural(salesInvoiceCount, 'sales invoice')}, before credit notes.`;
}

/* The API's raw values ("unpaid") read as a field name in a row of prose. */
const PAYMENT_STATUS_LABEL: Record<Invoice['payment_status'], string> = {
  paid: 'Paid',
  partial: 'Part paid',
  unpaid: 'Unpaid',
};

type DashboardPayment = Pick<Invoice, 'payment_status' | 'paid_amount' | 'tds_amount' | 'credited_amount'>;

/** A credit note can settle a bill without a payment or tax withheld. */
export function dashboardStatusLabel(invoice: DashboardPayment): string {
  if (
    invoice.payment_status === 'paid' && invoice.paid_amount === 0 &&
    (invoice.tds_amount ?? 0) === 0 && (invoice.credited_amount ?? 0) > 0
  ) {
    return 'Credited';
  }
  return PAYMENT_STATUS_LABEL[invoice.payment_status];
}
