import { useCallback, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, CreditCard, Plus, Search, Tag } from "lucide-react";
import ApiFeedback from "../components/api/ApiFeedback";
import MetricCards from "../components/admin/MetricCards";
import useApiResource from "../hooks/useApiResource";
import { finityApi } from "../services/finityApi";
import { asArray, normalizedType } from "../utils/finance";

function loadPageData({ signal }) {
  return Promise.all([finityApi.categories({ signal }), finityApi.movements({ signal })])
    .then(([categories, movements]) => ({ categories, movements }));
}

export default function CategoriesPage() {
  const loader = useCallback(loadPageData, []);
  const { data, loading, error, reload } = useApiResource(loader);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("Todos");
  const [status, setStatus] = useState("Todos");
  const movements = asArray(data?.movements);
  const categories = asArray(data?.categories).map((item) => ({
    ...item,
    typeLabel: normalizedType(item.tipo),
    statusLabel: item.ativo ? "Ativa" : "Inativa",
    count: movements.filter((movement) => String(movement.idCategoria) === String(item.id)).length,
  }));
  const rows = useMemo(() => categories.filter((item) => item.nome.toLowerCase().includes(query.toLowerCase()) && (type === "Todos" || item.typeLabel === type) && (status === "Todos" || item.statusLabel === status)), [categories, query, type, status]);
  const entries = categories.filter((item) => item.typeLabel === "Entrada").length;
  const exits = categories.filter((item) => item.typeLabel === "Saída").length;
  const mostUsed = categories.slice().sort((a, b) => b.count - a.count)[0];

  return (
    <section className="admin-page">
      <div className="admin-page-heading"><div><h1>Categorias</h1><p>Organize suas movimentações financeiras por categorias e tenha um controle mais eficiente.</p></div><button className="primary-action" type="button" disabled title="A coleção não informa a rota de criação de categorias."><Plus size={16} /> Nova Categoria</button></div>
      <ApiFeedback loading={loading} error={error} onRetry={reload} />
      <MetricCards items={[
        { label: "Total de Categorias", value: loading ? "…" : String(categories.length), note: `${categories.filter((item) => item.ativo).length} ativas · ${categories.filter((item) => !item.ativo).length} inativas`, icon: Tag, tone: "purple" },
        { label: "Categorias de Entrada", value: loading ? "…" : String(entries), note: categories.length ? `${Math.round(entries / categories.length * 100)}% do total` : "Sem categorias", icon: ArrowUp, tone: "green" },
        { label: "Categorias de Saída", value: loading ? "…" : String(exits), note: categories.length ? `${Math.round(exits / categories.length * 100)}% do total` : "Sem categorias", icon: ArrowDown, tone: "red" },
        { label: "Mais Utilizada", value: mostUsed?.nome || "—", note: `${mostUsed?.count || 0} movimentações`, icon: CreditCard, tone: "purple" },
      ]} />
      <div className="admin-filterbar"><label className="admin-search"><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por nome da categoria..." /></label><label>Tipo<select value={type} onChange={(e) => setType(e.target.value)}><option>Todos</option><option>Entrada</option><option>Saída</option></select></label><label>Status<select value={status} onChange={(e) => setStatus(e.target.value)}><option>Todos</option><option>Ativa</option><option>Inativa</option></select></label><button className="admin-clear" type="button" onClick={() => { setQuery(""); setType("Todos"); setStatus("Todos"); }}>⟲ &nbsp; Limpar filtros</button></div>
      <div className="admin-table-card"><div className="admin-table-scroll"><table className="admin-table"><thead><tr><th><input type="checkbox" aria-label="Selecionar todas" /></th><th>Nome</th><th>Tipo</th><th>Descrição</th><th>Movimentações</th><th>Status</th><th>Ações</th></tr></thead><tbody>
        {rows.map((item, index) => <tr key={item.id}><td><input type="checkbox" aria-label={`Selecionar ${item.nome}`} /></td><td><span className="category-name-cell"><i className={`category-icon ${["green", "purple", "red", "pink", "blue"][index % 5]}`}>{item.nome?.slice(0, 1).toUpperCase()}</i><strong>{item.nome}</strong></span></td><td><span className={`admin-badge ${item.typeLabel === "Entrada" ? "kind-income" : "kind-expense"}`}>{item.typeLabel}</span></td><td>{item.descricao || "—"}</td><td>{item.count}</td><td><span className={`admin-badge status-${item.statusLabel.toLowerCase()}`}>{item.statusLabel}</span></td><td><button className="admin-more" type="button" aria-label={`Ações para ${item.nome}`}>⋮</button></td></tr>)}
        {!loading && !error && rows.length === 0 && <tr><td className="empty-results" colSpan="7">Nenhuma categoria encontrada.</td></tr>}
      </tbody></table></div><div className="admin-table-footer"><span>Mostrando {rows.length} de {categories.length} categorias</span><div><button type="button" disabled>‹</button><button className="selected" type="button">1</button><button type="button" disabled>›</button></div></div></div>
    </section>
  );
}
