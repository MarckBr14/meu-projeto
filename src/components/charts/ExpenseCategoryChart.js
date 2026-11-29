import { useCallback } from "react";
import ApiFeedback from "../api/ApiFeedback";
import useApiResource from "../../hooks/useApiResource";
import { finityApi } from "../../services/finityApi";
import { asArray, normalizedType, toAmount } from "../../utils/finance";

const colors = ["#8b00ff", "#e22bc4", "#f2bd19", "#58bf4c", "#46bba3"];

function loadExpenseCategories({ signal }) {
  return Promise.all([
    finityApi.movements({ signal }),
    finityApi.categories({ signal }),
  ]).then(([movements, categories]) => ({ movements, categories }));
}

export default function ExpenseCategoryChart() {
  const loader = useCallback(loadExpenseCategories, []);
  const { data, loading, error, reload } = useApiResource(loader);
  const categories = asArray(data?.categories);
  const amounts = new Map();

  asArray(data?.movements)
    .filter((item) => normalizedType(item.tipo) === "Saída" && !item.cancelada)
    .forEach((item) => {
      const id = String(item.idCategoria ?? "sem-categoria");
      amounts.set(id, (amounts.get(id) || 0) + toAmount(item.valor));
    });

  const total = [...amounts.values()].reduce((sum, value) => sum + value, 0);
  const items = [...amounts.entries()]
    .map(([id, amount], index) => ({
      name: categories.find((item) => String(item.id) === id)?.nome || "Outros",
      amount,
      percent: total ? (amount / total) * 100 : 0,
      color: colors[index % colors.length],
    }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5);

  return (
    <section className="dashboard-panel expense-category-panel">
      <h2 className="chart-title">Despesas por Categorias</h2>
      <ApiFeedback loading={loading} error={error} onRetry={reload} empty={!loading && !error && items.length === 0} emptyText="Sem despesas para exibir." />
      {!loading && !error && items.length > 0 && (
        <div className="rings-content">
          <div className="rings-chart" aria-label="Despesas por categorias">
            {items.map((item, index) => (
              <div key={item.name} className="ring-track" style={{
                width: `${100 - index * 13}%`,
                height: `${100 - index * 13}%`,
                "--ring-color": item.color,
                "--ring-progress": `${item.percent}%`,
              }}><span /></div>
            ))}
          </div>
          <div className="rings-legend">
            {items.map((item) => <div className="rings-legend-item" key={item.name}><span style={{ backgroundColor: item.color }} />{item.name}</div>)}
          </div>
        </div>
      )}
    </section>
  );
}
