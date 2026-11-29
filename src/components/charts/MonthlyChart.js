import { useCallback } from "react";
import ApiFeedback from "../api/ApiFeedback";
import useApiResource from "../../hooks/useApiResource";
import { finityApi } from "../../services/finityApi";
import { asArray, dateValue, formatCurrency, toAmount } from "../../utils/finance";

function loadMovements({ signal }) {
  return finityApi.movements({ signal });
}

export default function MonthlyChart() {
  const loader = useCallback(loadMovements, []);
  const { data, loading, error, reload } = useApiResource(loader);
  const movements = asArray(data).filter((item) => !item.cancelada);
  const latestDate = movements
    .map((item) => dateValue(item.dataMovimentacao))
    .filter(Boolean)
    .sort((a, b) => b - a)[0] || new Date();
  const monthBuckets = [];

  for (let offset = 5; offset >= 0; offset -= 1) {
    const monthDate = new Date(latestDate.getFullYear(), latestDate.getMonth() - offset, 1);
    const key = `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, "0")}`;
    const value = movements.reduce((sum, item) => {
      const date = dateValue(item.dataMovimentacao);
      return date && `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}` === key
        ? sum + toAmount(item.valor)
        : sum;
    }, 0);
    monthBuckets.push({ key, month: monthDate.toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""), value });
  }

  const maxValue = Math.max(...monthBuckets.map((item) => item.value), 1);
  const total = monthBuckets.reduce((sum, item) => sum + item.value, 0);

  return (
    <section className="dashboard-panel monthly-chart">
      <div className="cashflow-heading"><div><span>Fluxo de caixa</span><strong>{formatCurrency(total)}</strong></div></div>
      <ApiFeedback loading={loading} error={error} onRetry={reload} empty={!loading && !error && movements.length === 0} emptyText="Sem movimentações para exibir." />
      {!loading && !error && movements.length > 0 && (
        <div className="cashflow-chart">
          <div className="chart-axis" aria-hidden="true"><span>50k</span><span>40k</span><span>30k</span><span>20k</span><span>10k</span><span>0k</span></div>
          <div className="cashflow-bars">
            {monthBuckets.map(({ key, month, value }) => <div className="cashflow-month" key={key}><div className="cashflow-bar-area"><div className="cashflow-bar" style={{ height: `${Math.max(value ? (value / maxValue) * 100 : 0, value ? 8 : 0)}%` }} title={`${month}: ${formatCurrency(value)}`} /></div><span>{month}</span></div>)}
          </div>
        </div>
      )}
    </section>
  );
}
