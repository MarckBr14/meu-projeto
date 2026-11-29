import { useCallback } from "react";
import { ArrowDown, ArrowRight, ArrowUp, Landmark } from "lucide-react";
import { Link } from "react-router-dom";
import ApiFeedback from "./api/ApiFeedback";
import useApiResource from "../hooks/useApiResource";
import { finityApi } from "../services/finityApi";
import { asArray, dateValue, formatCurrency, formatDate, lookupName, normalizedType } from "../utils/finance";

function loadRecent({ signal }) {
  return Promise.all([
    finityApi.movements({ signal }),
    finityApi.categories({ signal }),
  ]).then(([movements, categories]) => ({ movements, categories }));
}

export default function TransactionsList() {
  const loader = useCallback(loadRecent, []);
  const { data, loading, error, reload } = useApiResource(loader);
  const categories = asArray(data?.categories);
  const transactions = asArray(data?.movements)
    .slice()
    .sort((a, b) => (dateValue(b.dataMovimentacao)?.getTime() || 0) - (dateValue(a.dataMovimentacao)?.getTime() || 0))
    .slice(0, 5);

  return (
    <section className="dashboard-panel transactions-panel">
      <div className="recent-heading">
        <h2>Movimentações Recentes</h2>
        <Link to="/movimentacoes">Ver todas <ArrowRight size={14} /></Link>
      </div>
      <ApiFeedback loading={loading} error={error} onRetry={reload} empty={!loading && !error && transactions.length === 0} emptyText="Nenhuma movimentação encontrada." />
      {!loading && !error && transactions.length > 0 && (
        <div className="recent-table-scroll">
          <table className="recent-table">
            <thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th>Tipo</th><th>Valor</th><th>Status</th></tr></thead>
            <tbody>{transactions.map((item) => {
              const type = normalizedType(item.tipo);
              return (
                <tr key={item.id}>
                  <td><span className="recent-date"><Landmark size={12} />{formatDate(item.dataMovimentacao)}</span></td>
                  <td>{item.descricao}</td>
                  <td><span className="recent-category"><i className="category-dot" />{lookupName(categories, item.idCategoria)}</span></td>
                  <td><span className={`recent-type ${type === "Entrada" ? "income" : "expense"}`}>{type === "Entrada" ? <ArrowUp size={13} /> : <ArrowDown size={13} />}{type}</span></td>
                  <td>{type === "Saída" ? "− " : "+ "}{formatCurrency(item.valor)}</td>
                  <td><span className={`recent-status ${item.cancelada ? "pending" : "done"}`}>{item.cancelada ? "Cancelada" : "Concluída"}</span></td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}
