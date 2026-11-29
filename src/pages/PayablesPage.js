import { useCallback, useMemo, useState } from "react";
import { CalendarDays, Clock3, FileText, Plus, Search } from "lucide-react";
import ApiFeedback from "../components/api/ApiFeedback";
import useApiResource from "../hooks/useApiResource";
import { finityApi } from "../services/finityApi";
import { accountStatus, asArray, dateValue, formatCurrency, formatDate, lookupName, toAmount } from "../utils/finance";
import "../styles/transactions.css";

function loadPageData({ signal }) {
  return Promise.all([finityApi.payables({ signal }), finityApi.categories({ signal})])
    .then(([items, categories]) => ({ items, categories }));
}

export default function PayablesPage() {
  const loader = useCallback(loadPageData, []);
  const { data, loading, error, reload } = useApiResource(loader);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("Todos");
  const [category, setCategory] = useState("Todas");
  const items = asArray(data?.items).map((item) => ({ ...item, statusLabel: accountStatus(item, "payable"), categoryName: lookupName(data?.categories, item.idCategoria) }));
  const filtered = useMemo(() => {
    const query = search.toLowerCase().trim();
    return items.filter((item) => {
      const textMatch = !query || `${item.descricao} ${item.categoryName}`.toLowerCase().includes(query);
      const statusMatch = status === "Todos" || (status === "A vencer" ? item.statusLabel.startsWith("A vencer") || item.statusLabel.startsWith("Vence") : item.statusLabel === status);
      return textMatch && statusMatch && (category === "Todas" || item.categoryName === category);
    });
  }, [items, search, status, category]);

  const open = items.filter((item) => !["Paga", "Cancelada"].includes(item.statusLabel));
  const amount = (collection) => collection.reduce((sum, item) => sum + toAmount(item.saldoPendente ?? item.valorOriginal), 0);
  const isOverdue = (item) => item.statusLabel === "Vencida";
  const dueInRange = (item, max, min = 0) => {
    const due = dateValue(item.dataVencimento);
    if (!due) return false;
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const days = Math.ceil((due.getTime() - today.getTime()) / 86400000);
    return days >= min && days <= max;
  };

  return (
    <section className="transactions-page">
      <div className="transactions-heading"><div><h1>Contas a Pagar</h1><p>Acompanhe os compromissos financeiros que ainda precisam ser pagos.</p></div><button className="primary-action" type="button" disabled title="A coleção não informa a rota de criação de contas a pagar."><Plus size={16} /> Nova Conta a Pagar</button></div>
      <ApiFeedback loading={loading} error={error} onRetry={reload} />
      <div className="transaction-summary">
        <article><span className="summary-icon red"><CalendarDays size={19} /></span><div><small>Total a Pagar</small><strong>{formatCurrency(amount(open))}</strong><p>{open.length} contas em aberto</p></div></article>
        <article><span className="summary-icon purple"><FileText size={19} /></span><div><small>Vencidas</small><strong>{formatCurrency(amount(open.filter(isOverdue)))}</strong><p>{open.filter(isOverdue).length} contas vencidas</p></div></article>
        <article><span className="summary-icon yellow"><Clock3 size={19} /></span><div><small>Vencem em até 7 dias</small><strong>{formatCurrency(amount(open.filter((item) => dueInRange(item, 7))))}</strong><p>Próximos vencimentos</p></div></article>
        <article><span className="summary-icon green"><CalendarDays size={19} /></span><div><small>Vencem após 7 dias</small><strong>{formatCurrency(amount(open.filter((item) => dueInRange(item, Infinity, 8))))}</strong><p>Contas futuras</p></div></article>
      </div>
      <div className="transaction-filters">
        <label className="transaction-search"><Search size={16} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por descrição, fornecedor, categoria ou valor..." /></label>
        <label>Status<select value={status} onChange={(e) => setStatus(e.target.value)}><option>Todos</option><option>Vencida</option><option>A vencer</option><option>Parcial</option><option>Paga</option></select></label>
        <label>Categoria<select value={category} onChange={(e) => setCategory(e.target.value)}><option>Todas</option>{asArray(data?.categories).map((item) => <option key={item.id}>{item.nome}</option>)}</select></label>
        <label>Fornecedor<input type="text" value="Todos" readOnly /></label>
        <label className="period-filter">Período<input type="text" value="Todos os períodos" readOnly /></label>
        <button className="clear-filters" type="button" onClick={() => { setSearch(""); setStatus("Todos"); setCategory("Todas"); }}>Limpar filtros</button>
      </div>
      <div className="transaction-table-wrap"><table className="transaction-table"><thead><tr><th><input type="checkbox" aria-label="Selecionar todas" /></th><th>Data de emissão</th><th>Vencimento</th><th>Descrição</th><th>Categoria</th><th>Valor</th><th>Status</th><th>Ações</th></tr></thead><tbody>
        {filtered.map((item) => <tr key={item.id}><td><input type="checkbox" aria-label={`Selecionar ${item.descricao}`} /></td><td>{formatDate(item.dataEmissao)}</td><td className={item.statusLabel === "Vencida" ? "type-expense" : ""}>{formatDate(item.dataVencimento)}</td><td>{item.descricao}</td><td><span className="table-category"><i />{item.categoryName}</span></td><td>{formatCurrency(item.saldoPendente ?? item.valorOriginal)}</td><td><span className={`table-status ${item.statusLabel === "Vencida" ? "overdue" : ["Paga", "Cancelada"].includes(item.statusLabel) ? "complete" : "pending"}`}>{item.statusLabel}</span></td><td><button className="row-menu" type="button" aria-label={`Ações da conta ${item.descricao}`}>⋮</button></td></tr>)}
        {!loading && !error && filtered.length === 0 && <tr><td className="empty-results" colSpan="8">Nenhuma conta a pagar encontrada.</td></tr>}
      </tbody></table><footer className="table-footer"><span>Mostrando {filtered.length} de {items.length} contas a pagar</span><div><button type="button" disabled>‹</button><button className="selected" type="button">1</button><button type="button" disabled>›</button></div></footer></div>
    </section>
  );
}
