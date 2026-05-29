-- mv_monthly_revenue: revenue aggregated per calendar month from completed transactions.
-- Unique index on `month` enables REFRESH CONCURRENTLY without an exclusive lock.
CREATE MATERIALIZED VIEW mv_monthly_revenue AS
SELECT
  to_char(date_trunc('month', "createdAt"), 'YYYY-MM')  AS month,
  to_char(date_trunc('month', "createdAt"), 'Mon YYYY') AS month_label,
  COUNT(*)::int                                          AS total_orders,
  COALESCE(SUM(amount), 0)                              AS total_revenue,
  COALESCE(AVG(amount), 0)                              AS avg_order_value
FROM "Transaction"
WHERE status = 'COMPLETED'
GROUP BY date_trunc('month', "createdAt")
ORDER BY date_trunc('month', "createdAt");

CREATE UNIQUE INDEX mv_monthly_revenue_month_idx ON mv_monthly_revenue (month);

-- mv_daily_revenue: revenue aggregated per calendar day from completed transactions.
CREATE MATERIALIZED VIEW mv_daily_revenue AS
SELECT
  ("createdAt"::date)               AS day,
  COUNT(*)::int                     AS total_orders,
  COALESCE(SUM(amount), 0)         AS total_revenue
FROM "Transaction"
WHERE status = 'COMPLETED'
GROUP BY ("createdAt"::date)
ORDER BY ("createdAt"::date);

CREATE UNIQUE INDEX mv_daily_revenue_day_idx ON mv_daily_revenue (day);

-- mv_product_revenue: revenue per product from completed transaction items.
CREATE MATERIALIZED VIEW mv_product_revenue AS
SELECT
  ti."productName"              AS product_name,
  SUM(ti.quantity)::int         AS total_sold,
  COALESCE(SUM(ti.subtotal), 0) AS total_revenue
FROM "TransactionItem" ti
JOIN "Transaction" t ON t.id = ti."transactionId"
WHERE t.status = 'COMPLETED'
GROUP BY ti."productName"
ORDER BY SUM(ti.subtotal) DESC;

CREATE UNIQUE INDEX mv_product_revenue_product_name_idx ON mv_product_revenue (product_name);

-- mv_transaction_summary: single-row KPI snapshot.
-- id is always 1 so the unique index satisfies the CONCURRENTLY requirement.
CREATE MATERIALIZED VIEW mv_transaction_summary AS
SELECT
  1::bigint                                                                                     AS id,
  COUNT(*)::int                                                                                 AS total_transactions,
  COUNT(*) FILTER (WHERE status = 'COMPLETED')::int                                            AS completed,
  COUNT(*) FILTER (WHERE status = 'PENDING')::int                                              AS pending,
  COUNT(*) FILTER (WHERE status = 'CANCELLED')::int                                            AS cancelled,
  COALESCE(SUM(amount) FILTER (WHERE status = 'COMPLETED'), 0)                                AS total_revenue,
  COALESCE(SUM(amount) FILTER (WHERE status = 'COMPLETED'
    AND date_trunc('month', "createdAt") = date_trunc('month', now())), 0)                    AS revenue_this_month,
  COALESCE(SUM(amount) FILTER (WHERE status = 'COMPLETED'
    AND date_trunc('month', "createdAt") = date_trunc('month', now() - interval '1 month')), 0) AS revenue_last_month
FROM "Transaction";

CREATE UNIQUE INDEX mv_transaction_summary_id_idx ON mv_transaction_summary (id);
