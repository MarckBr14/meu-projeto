import { useCallback, useMemo, useState } from "react";
import { Plus, Search, UsersRound, UserRoundCheck, Clock3 } from "lucide-react";
import ApiFeedback from "../components/api/ApiFeedback";
import MetricCards from "../components/admin/MetricCards";
import useApiResource from "../hooks/useApiResource";
import { finityApi } from "../services/finityApi";
import { asArray, formatDate, lookupName } from "../utils/finance";

function loadPageData({ signal }) {
  return Promise.all([finityApi.users({ signal }), finityApi.profiles({ signal })])
    .then(([users, profiles]) => ({ users, profiles }));
}

export default function UsersPage() {
  const loader = useCallback(loadPageData, []);
  const { data, loading, error, reload } = useApiResource(loader);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("Todos");
  const [role, setRole] = useState("Todos");
  const users = asArray(data?.users).map((user) => ({
    ...user,
    roleName: lookupName(data?.profiles, user.idPerfil, "Perfil não informado"),
    statusLabel: user.ativo ? "Ativo" : "Inativo",
  }));
  const rows = useMemo(() => users.filter((user) => {
    const text = `${user.nome} ${user.email}`.toLowerCase();
    return text.includes(query.toLowerCase()) && (status === "Todos" || user.statusLabel === status) && (role === "Todos" || user.roleName === role);
  }), [users, query, status, role]);
  const activeCount = users.filter((user) => user.ativo).length;
  const adminCount = users.filter((user) => user.roleName.toLowerCase().includes("admin")).length;

  return (
    <section className="admin-page">
      <div className="admin-page-heading"><div><h1>Usuários</h1><p>Gerencie os usuários que têm acesso ao sistema e defina suas permissões.</p></div><button className="primary-action" type="button" disabled title="A coleção não informa a rota de criação de usuários."><Plus size={16} /> Novo Usuário</button></div>
      <ApiFeedback loading={loading} error={error} onRetry={reload} />
      <MetricCards items={[
        { label: "Total de Usuários", value: loading ? "…" : String(users.length), note: `${activeCount} ativos · ${users.length - activeCount} inativos`, icon: UsersRound, tone: "purple" },
        { label: "Usuários Administradores", value: loading ? "…" : String(adminCount), note: users.length ? `${Math.round(adminCount / users.length * 100)}% do total` : "Sem usuários", icon: UserRoundCheck, tone: "green" },
        { label: "Usuários Operacionais", value: loading ? "…" : String(users.length - adminCount), note: "Conforme perfis da API", icon: UserRoundCheck, tone: "blue" },
        { label: "Último Acesso", value: "—", note: "A API não informa último acesso", icon: Clock3, tone: "yellow" },
      ]} />
      <div className="admin-filterbar"><label className="admin-search"><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por nome ou e-mail..." /></label><label>Status<select value={status} onChange={(e) => setStatus(e.target.value)}><option>Todos</option><option>Ativo</option><option>Inativo</option></select></label><label>Perfil<select value={role} onChange={(e) => setRole(e.target.value)}><option>Todos</option>{asArray(data?.profiles).map((profile) => <option key={profile.id}>{profile.nome}</option>)}</select></label><button className="admin-clear" type="button" onClick={() => { setQuery(""); setStatus("Todos"); setRole("Todos"); }}>⟲ &nbsp; Limpar filtros</button></div>
      <div className="admin-table-card"><div className="admin-table-scroll"><table className="admin-table users-table"><thead><tr><th><input type="checkbox" aria-label="Selecionar todos" /></th><th>Nome</th><th>E-mail</th><th>Perfil</th><th>Cadastro</th><th>Status</th><th>Ações</th></tr></thead><tbody>
        {rows.map((user) => <tr key={user.id}><td><input type="checkbox" aria-label={`Selecionar ${user.nome}`} /></td><td><span className="user-name-cell"><i className="user-initials violet">{String(user.nome || "?").split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</i><span><strong>{user.nome}</strong><small>{user.roleName}</small></span></span></td><td>{user.email}</td><td><span className={`admin-badge ${user.roleName.toLowerCase().includes("admin") ? "role-admin" : "role-operator"}`}>{user.roleName}</span></td><td>{formatDate(user.dataCadastro)}</td><td><span className={`admin-badge status-${user.statusLabel.toLowerCase()}`}>{user.statusLabel}</span></td><td><button className="admin-more" type="button" aria-label={`Ações para ${user.nome}`}>•••</button></td></tr>)}
        {!loading && !error && rows.length === 0 && <tr><td className="empty-results" colSpan="7">Nenhum usuário encontrado.</td></tr>}
      </tbody></table></div><div className="admin-table-footer"><span>Mostrando {rows.length} de {users.length} usuários</span><div><button type="button" disabled>‹</button><button className="selected" type="button">1</button><button type="button" disabled>›</button></div></div></div>
    </section>
  );
}
