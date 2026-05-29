export interface DashboardSummary {
  total_transactions: number;
  completed:          number;
  pending:            number;
  cancelled:          number;
  total_revenue:      string;
  revenue_this_month: string;
  revenue_last_month: string;
}

export interface MonthlyRevenue {
  month:           string;
  month_label:     string;
  total_orders:    number;
  total_revenue:   string;
  avg_order_value: string;
}

export interface ProductRevenue {
  product_name:  string;
  total_sold:    number;
  total_revenue: string;
}

export interface RecentTransaction {
  id:            string;
  customerName:  string;
  amount:        string;
  status:        string;
  paymentMethod: string | null;
  createdAt:     string;
}

export interface DashboardData {
  summary:            DashboardSummary | null;
  monthlyRevenue:     MonthlyRevenue[];
  productRevenue:     ProductRevenue[];
  recentTransactions: RecentTransaction[];
}
