import { useCallback, useMemo, useState } from "react";
import { BriefcaseBusiness, Clock3, Network, Plus, Search, Wallet } from "lucide-react";
import ApiFeedback from "../components/api/ApiFeedback";
import MetricCards from "../components/admin/MetricCards";
import useApiResource from "../hooks/useApiResource";
import { finityApi } from "../services/finityApi";
import { asArray, normalizedType, toAmount } from "../utils/finance";

function loadPageData({ signal }) {
  return Promise.all([finityApi.costCenters({ signal }), finityApi.movements({ signal })])
    .then(([centers, movements]) => ({ centers, movements }));
}

export default function CostCentersPage() {
  const loader = useCallback(loadPageData, []);
  const { data, loading, error, reload } = useApiResource(loader);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("Todos");
  const [type, setType] = useState("Todos");
  const movements = asArray(data?.movements);
  const centers = asArray(data?.centers).map((item) => {
    const centerMovements = movements.filter((movement) => String(movement.idCentroCusto) === String(item.id));
    return {
      ...item,
      typeLabel: normalizedType(item.tipo),
      statusLabel: item.ativo === false ? "Inativo" : "Ativo",
      ownerName: item.responsavel?.nome || item.nomeResponsavel || "—",
      count: item.quantidadeMovimentacoes ?? centerMovements.length,
      total: item.valorTotal ?? centerMovements.reduce((sum, movement) => sum + toAmount(movement.valor), 0),
    };
  });
  const rows = useMemo(() => centers.filter((item) => `${item.nome || ""} ${item.descricao || ""} ${item.ownerName}`.toLowerCase().includes(query.toLowerCase()) && (status === "Todos" || item.statusLabel === status) && (type === "Todos" || item.typeLabel === type)), [centers, query, status, type]);
  const countByCenter = new Map(centers.map((item) => [String(item.id), item.count]));
  const topCenter = centers.slice().sort((a, b) => b.count - a.count)[0];
  const highestValue = centers.slice().sort((a, b) => b.total - a.total)[0];

  return (
    <section className="admin-page">
      <div className="admin-page-heading"><div><h1>Centro de custos</h1><p>Organize e acompanhe os custos da sua empresa por centro de custo.</p></div><button className="primary-action" type="button" disabled title="A coleção não informa a rota de criação de centros de custo."><Plus size={16} /> Novo Centro de custo</button></div>
      <ApiFeedback loading={loading} error={error} onRetry={reload} empty={!loading && !error && centers.length === 0} emptyText="A API ainda não possui centros de custo cadastrados." />
      <MetricCards items={[
        { label: "Total de Centros de custo", value: loading ? "…" : String(centers.length), note: `${centers.filter((item) => item.statusLabel === "Ativo").length} ativos · ${centers.filter((item) => item.statusLabel === "Inativo").length} inativos`, icon: BriefcaseBusiness, tone: "purple" },
        { label: "Total de Movimentações", value: loading ? "…" : String(movements.filter((item) => item.idCentroCusto != null).length), note: "Associadas a um centro de custo", icon: Network, tone: "green" },
        { label: "Centro mais utilizado", value: topCenter?.nome || "—", note: topCenter ? `${countByCenter.get(String(topCenter.id))} movimentações` : "Sem centros cadastrados", icon: Clock3, tone: "yellow" },
        { label: "Maior valor movimentado", value: highestValue?.nome || "—", note: highestValue ? new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(highestValue.total) : "Sem centros cadastrados", icon: Wallet, tone: "blue" },
      ]} />
      <div className="admin-filterbar"><label className="admin-search"><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por nome, descrição ou responsável..." /></label><label>Status<select value={status} onChange={(e) => setStatus(e.target.value)}><option>Todos</option><option>Ativo</option><option>Inativo</option></select></label><label>Tipo<select value={type} onChange={(e) => setType(e.target.value)}><option>Todos</option><option>Entrada</option><option>Saída</option></select></label><button className="admin-clear" type="button" onClick={() => { setQuery(""); setStatus("Todos"); setType("Todos"); }}>⟲ &nbsp; Limpar filtros</button></div>
      <div className="admin-table-card"><div className="admin-table-scroll"><table className="admin-table"><thead><tr><th><input type="checkbox" aria-label="Selecionar todos" /></th><th>Nome</th><th>Descrição</th><th>Tipo</th><th>Responsável</th><th>Movimentações</th><th>Valor total</th><th>Status</th><th>Ações</th></tr></thead><tbody>
        {rows.map((item, index) => <tr key={item.id}><td><input type="checkbox" aria-label={`Selecionar ${item.nome}`} /></td><td><span className="category-name-cell"><i className={`category-icon ${["purple", "blue", "green", "yellow", "pink"][index % 5]}`}>{item.nome?.slice(0, 1).toUpperCase()}</i><strong>{item.nome}</strong></span></td><td>{item.descricao || "—"}</td><td><span className={`admin-badge ${item.typeLabel === "Entrada" ? "kind-income" : "kind-expense"}`}>{item.typeLabel}</span></td><td>{item.ownerName}</td><td>{item.count}</td><td>{new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(item.total)}</td><td><span className={`admin-badge status-${item.statusLabel.toLowerCase()}`}>{item.statusLabel}</span></td><td><button className="admin-more" type="button" aria-label={`Ações para ${item.nome}`}>•••</button></td></tr>)}
        {!loading && !error && rows.length === 0 && centers.length > 0 && <tr><td className="empty-results" colSpan="9">Nenhum centro de custo corresponde aos filtros.</td></tr>}
      </tbody></table></div><div className="admin-table-footer"><span>Mostrando {rows.length} de {centers.length} centros de custo</span><div><button type="button" disabled>‹</button><button className="selected" type="button">1</button><button type="button" disabled>›</button></div></div></div>
    </section>
  );
}
