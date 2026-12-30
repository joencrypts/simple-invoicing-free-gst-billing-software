import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import DashboardPage from './DashboardPage';
import { PaymentStatusDonut } from '../components/DashboardCharts';
import { allDatesCopy, averageInvoiceCopy, dashboardStatusLabel, netSalesCopy } from '../utils/dashboardCopy';

vi.hoisted(() => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {} });
});

let activeFY: { id: number; label: string; start_date: string; end_date: string } | null = null;
vi.mock('../context/FYContext', () => ({
  useFY: () => ({ activeFY, fyList: activeFY ? [activeFY] : [], loading: false }),
}));
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ isAuthenticated: true, isAdmin: true, userId: 1 }),
}));

function render() {
  const client = new QueryClient();
  try {
    return renderToStaticMarkup(
      <QueryClientProvider client={client}>
        <StaticRouter location="/"><DashboardPage /></StaticRouter>
      </QueryClientProvider>,
    );
  } finally {
    client.clear();
  }
}

beforeEach(() => {
  activeFY = null;
});

describe('Dashboard period', () => {
  it('says the figures are not only for the selected financial year', () => {
    activeFY = { id: 1, label: '2026-27', start_date: '2026-04-01', end_date: '2027-03-31' };
    expect(render()).toContain(
      '<p class="section-copy">All dates, not only FY 2026-27. For one year, open <a href="/analytics">Analytics</a>.</p>',
    );
  });

  it('says the figures cover all dates when no financial year is selected', () => {
    expect(render()).toContain(
      '<p class="section-copy">All dates. For one period, open <a href="/analytics">Analytics</a>.</p>',
    );
  });

  it('does not say FY twice when the label already has it', () => {
    expect(allDatesCopy('FY 2026-27')).toBe('All dates, not only FY 2026-27. For one year, open');
  });

  it('says what the Net sales card counts', () => {
    expect(render()).toContain(netSalesCopy(0));
    expect(netSalesCopy(0)).toBe('0 sales invoices, all dates, less credit notes.');
    expect(netSalesCopy(1)).toBe('1 sales invoice, all dates, less credit notes.');
    expect(netSalesCopy(3)).toBe('3 sales invoices, all dates, less credit notes.');
  });

  it('says what the Avg invoice card averages', () => {
    expect(render()).toContain(averageInvoiceCopy(0));
    expect(render()).not.toContain('received all-time');
    expect(averageInvoiceCopy(0)).toBe('No sales invoices yet.');
    expect(averageInvoiceCopy(1)).toBe('Average of 1 sales invoice, before credit notes.');
    expect(averageInvoiceCopy(3)).toBe('Average of 3 sales invoices, before credit notes.');
  });
});

describe('Dashboard payment status', () => {
  it('only labels bills fully settled by credit notes as Credited', () => {
    const bill = { payment_status: 'paid', paid_amount: 0, credited_amount: 682.5 } as const;
    expect(dashboardStatusLabel(bill)).toBe('Credited');
    expect(dashboardStatusLabel({ ...bill, tds_amount: 0 })).toBe('Credited');
    expect(dashboardStatusLabel({ ...bill, tds_amount: 25 })).toBe('Paid');
    expect(dashboardStatusLabel({ ...bill, paid_amount: 500 })).toBe('Paid');
    expect(dashboardStatusLabel({ payment_status: 'paid', paid_amount: 500 })).toBe('Paid');
    expect(dashboardStatusLabel({ ...bill, payment_status: 'unpaid' })).toBe('Unpaid');
    expect(dashboardStatusLabel({ ...bill, payment_status: 'partial', paid_amount: 50 })).toBe('Part paid');
  });

  it('includes credits in the donut total and keeps the legend row at zero', () => {
    const donut = (credited: number) => renderToStaticMarkup(
      <PaymentStatusDonut paid={1} partial={0} unpaid={1} credited={credited} />,
    );
    expect(donut(1)).toContain('class="donut__total">3</text>');
    expect(donut(1)).toContain('donut__arc--credited');
    expect(donut(0)).toContain('<span>Credited</span><strong>0</strong>');
  });
});
