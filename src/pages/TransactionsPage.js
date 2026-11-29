import { useCallback, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowUp, List, Plus, Search, Wallet } from "lucide-react";
import ApiFeedback from "../components/api/ApiFeedback";
import useApiResource from "../hooks/useApiResource";
import { finityApi } from "../services/finityApi";
import { asArray, dateValue, formatCurrency, formatDate, lookupName, normalizedType, toAmount } from "../utils/finance";
import "../styles/transactions.css";

function loadPageData({ signal }) {
  return Promise.all([
    finityApi.movements({ signal }),
    finityApi.categories({ signal }),
    finityApi.costCenters({ signal }),
  ]).then(([movements, categories, centers]) => ({ movements, categories, centers }));
}

export default function TransactionsPage() {
  const loader = useCallback(loadPageData, []);
  const { data, loading, error, reload } = useApiResource(loader);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("Todos");
  const [category, setCategory] = useState("Todas");
  const [costCenter, setCostCenter] = useState("Todos");
  const categories = asArray(data?.categories);
  const centers = asArray(data?.centers);
  const movements = asArray(data?.movements).map((item) => ({
    ...item,
    type: normalizedType(item.tipo),
    categoryName: lookupName(categories, item.idCategoria),
    centerName: lookupName(centers, item.idCentroCusto),
  }));

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return movements.filter((item) => {
      const matchesText = !query || `${item.descricao} ${item.categoryName} ${item.valor}`.toLowerCase().includes(query);
      return matchesText && (type === "Todos" || item.type === type) && (category === "Todas" || item.categoryName === category) && (costCenter === "Todos" || item.centerName === costCenter);
    });
  }, [movements, search, type, category, costCenter]);

  const income = movements.filter((item) => item.type === "Entrada").reduce((sum, item) => sum + toAmount(item.valor), 0);
  const expense = movements.filter((item) => item.type === "Saída").reduce((sum, item) => sum + toAmount(item.valor), 0);
  const formatCount = (count) => `${count} movimentações carregadas da API`;

  return (
    <section className="transactions-page">
      <div className="transactions-heading"><div><h1>Movimentações</h1><p>Gerencie todas as suas entradas e saídas financeiras em um só lugar.</p></div><Link className="primary-action" to="/movimentacoes/nova"><Plus size={16} /> Nova Movimentação</Link></div>
      <ApiFeedback loading={loading} error={error} onRetry={reload} />

      <div className="transaction-summary">
        <article><span className="summary-icon green"><ArrowDown size={19} /></span><div><small>Total de Entradas</small><strong>{formatCurrency(income)}</strong><p>{movements.filter((item) => item.type === "Entrada").length} entradas</p></div></article>
        <article><span className="summary-icon red"><ArrowUp size={19} /></span><div><small>Total de Saídas</small><strong>{formatCurrency(expense)}</strong><p>{movements.filter((item) => item.type === "Saída").length} saídas</p></div></article>
        <article><span className="summary-icon purple"><Wallet size={19} /></span><div><small>Saldo do Período</small><strong>{formatCurrency(income - expense)}</strong><p>Entradas menos saídas</p></div></article>
        <article><span className="summary-icon blue"><List size={19} /></span><div><small>Total de Movimentações</small><strong>{movements.length}</strong><p>{formatCount(movements.length)}</p></div></article>
      </div>

      <div className="transaction-filters">
        <label className="transaction-search"><Search size={16} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por descrição, categoria ou valor..." /></label>
        <label>Tipo<select value={type} onChange={(e) => setType(e.target.value)}><option>Todos</option><option>Entrada</option><option>Saída</option></select></label>
        <label>Categoria<select value={category} onChange={(e) => setCategory(e.target.value)}><option>Todas</option>{categories.map((item) => <option key={item.id}>{item.nome}</option>)}</select></label>
        <label>Centro de custo<select value={costCenter} onChange={(e) => setCostCenter(e.target.value)}><option>Todos</option>{centers.map((item) => <option key={item.id}>{item.nome}</option>)}</select></label>
        <label className="period-filter">Período<input type="text" value="Todos os períodos" readOnly /></label>
        <button className="clear-filters" type="button" onClick={() => { setSearch(""); setType("Todos"); setCategory("Todas"); setCostCenter("Todos"); }}>Limpar filtros</button>
      </div>

      <div className="transaction-table-wrap"><table className="transaction-table"><thead><tr><th><input type="checkbox" aria-label="Selecionar todas" /></th><th>Data</th><th>Descrição</th><th>Categoria</th><th>Centro de custo</th><th>Tipo</th><th>Valor</th><th>Status</th><th>Ações</th></tr></thead><tbody>
        {filtered.map((item) => <tr key={item.id}><td><input type="checkbox" aria-label={`Selecionar ${item.descricao}`} /></td><td>{formatDate(item.dataMovimentacao)}</td><td><Link to={`/movimentacoes/${item.id}`}>{item.descricao}</Link></td><td><span className="table-category"><i />{item.categoryName}</span></td><td>{item.centerName}</td><td className={item.type === "Entrada" ? "type-income" : "type-expense"}>{item.type === "Entrada" ? <ArrowUp size={14} /> : <ArrowDown size={14} />}{item.type}</td><td>{item.type === "Saída" ? "− " : "+ "}{formatCurrency(item.valor)}</td><td><span className={`table-status ${item.cancelada ? "overdue" : "complete"}`}>{item.cancelada ? "Cancelada" : "Concluída"}</span></td><td><button className="row-menu" type="button" aria-label={`Ações para ${item.descricao}`}>⋮</button></td></tr>)}
        {!loading && !error && filtered.length === 0 && <tr><td className="empty-results" colSpan="9">Nenhuma movimentação encontrada.</td></tr>}
      </tbody></table><footer className="table-footer"><span>Mostrando {filtered.length} de {movements.length} movimentações</span><div><button type="button" disabled>‹</button><button className="selected" type="button">1</button><button type="button" disabled>›</button></div></footer></div>
    </section>
  );
}
