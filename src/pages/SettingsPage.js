import { useCallback, useState } from "react";
import { Bell, Building2, Check, CloudUpload, Database, Link2, LockKeyhole, Save, ShieldCheck, SlidersHorizontal, UsersRound } from "lucide-react";
import ApiFeedback from "../components/api/ApiFeedback";
import MetricCards from "../components/admin/MetricCards";
import useApiResource from "../hooks/useApiResource";
import { finityApi } from "../services/finityApi";
import { getSession } from "../services/auth";
import { asArray } from "../utils/finance";

const tabs = [
  { name: "Geral", icon: SlidersHorizontal },
  { name: "Notificações", icon: Bell },
  { name: "Integrações", icon: Link2 },
  { name: "Backup", icon: CloudUpload },
  { name: "Segurança", icon: LockKeyhole },
];

function loadSettingsData({ signal }) {
  return Promise.all([finityApi.companies({ signal }), finityApi.users({ signal }), finityApi.profiles({ signal })])
    .then(([companies, users, profiles]) => ({ companies, users, profiles }));
}

export default function SettingsPage() {
  const loader = useCallback(loadSettingsData, []);
  const { data, loading, error, reload } = useApiResource(loader);
  const [tab, setTab] = useState("Geral");
  const [darkMode, setDarkMode] = useState(false);
  const [autoUpdate, setAutoUpdate] = useState(true);
  const [showCents, setShowCents] = useState(true);
  const session = getSession();
  const company = asArray(data?.companies).find((item) => String(item.id) === String(session?.idEmpresa)) || asArray(data?.companies)[0];
  const users = asArray(data?.users);
  const profiles = asArray(data?.profiles);

  return (
    <section className="admin-page settings-page">
      <div className="admin-page-heading"><div><h1>Configurações</h1><p>Personalize o sistema de acordo com as necessidades da sua empresa.</p></div></div>
      <ApiFeedback loading={loading} error={error} onRetry={reload} />
      <MetricCards items={[
        { label: "Organização", value: company?.nomeFantasia || company?.razaoSocial || "—", note: company?.ativo ? "Ativa na API" : "Situação indisponível", icon: Building2, tone: "purple" },
        { label: "Total de usuários", value: loading ? "…" : String(users.length), note: `${users.filter((item) => item.ativo).length} ativos · ${users.filter((item) => !item.ativo).length} inativos`, icon: UsersRound, tone: "blue" },
        { label: "Perfis disponíveis", value: loading ? "…" : String(profiles.length), note: "Perfis retornados pela API", icon: ShieldCheck, tone: "green" },
        { label: "Última atualização", value: company?.dataCadastro ? new Date(company.dataCadastro).toLocaleDateString("pt-BR") : "—", note: "Cadastro da organização", icon: Database, tone: "purple" },
      ]} />
      <div className="settings-shell">
        <nav className="settings-tabs" aria-label="Seções de configurações">{tabs.map(({ name, icon: Icon }) => <button key={name} className={tab === name ? "active" : ""} onClick={() => setTab(name)} type="button"><Icon size={16} />{name}</button>)}</nav>
        {tab === "Geral" ? (
          <div className="settings-content">
            <div className="settings-column">
              <section className="admin-card"><h2>Informações da Organização</h2><p className="admin-subtitle">Dados retornados pela API.</p><div className="organization-summary"><span className="organization-logo">F</span><div><strong>{company?.nomeFantasia || company?.razaoSocial || "Empresa não cadastrada"}</strong><small>CNPJ: {company?.cnpj || "—"}</small><small>✉ {company?.email || "—"}</small></div><button className="outline-action" type="button" disabled>Editar</button></div></section>
              <section className="admin-card"><h2>Configurações Financeiras</h2><p className="admin-subtitle">Defina as regras e parâmetros do seu fluxo financeiro.</p><div className="settings-fields"><label>Moeda padrão<select defaultValue="Real (R$)"><option>Real (R$)</option><option>Dólar (US$)</option></select></label><label>Método de custo<select defaultValue="Médio ponderado"><option>Médio ponderado</option><option>FIFO</option></select></label><label>Dia de vencimento padrão<select defaultValue="5"><option>5</option><option>10</option><option>15</option></select></label><label>Regime tributário<select defaultValue="Lucro Presumido"><option>Lucro Presumido</option><option>Simples Nacional</option></select></label><label>Considerar fins de semana<select defaultValue="Próximo dia útil"><option>Próximo dia útil</option><option>Manter data</option></select></label><SwitchField label="Exibir centavos" description="Mostrar centavos nos valores." checked={showCents} onChange={setShowCents} /></div></section>
              <div className="settings-info"><ShieldCheck size={16} /> As alterações nas configurações gerais podem levar alguns minutos para serem aplicadas em todo o sistema.</div>
            </div>
            <div className="settings-column">
              <section className="admin-card"><h2>Personalização da Marca</h2><p className="admin-subtitle">Configure a identidade visual da sua organização.</p><div className="brand-preview"><span className="organization-logo">F</span><strong>finity</strong><button className="outline-action" type="button">Alterar logo</button></div><label className="brand-color">Cor principal<select defaultValue="#6C3BFF"><option>#6C3BFF</option><option>#2810C5</option></select></label><label className="brand-color">Cor secundária<select defaultValue="#EDE9FE"><option>#EDE9FE</option><option>#F1F2F7</option></select></label></section>
              <section className="admin-card"><h2>Sistema</h2><p className="admin-subtitle">Ajustes gerais de funcionamento do sistema.</p><SwitchField label="Modo escuro" description="Ative o modo escuro para uma melhor experiência." checked={darkMode} onChange={setDarkMode} /><SwitchField label="Atualizações automáticas" description="Mantenha o sistema sempre atualizado." checked={autoUpdate} onChange={setAutoUpdate} /><div className="logs-row"><div><strong>Logs do sistema</strong><small>Visualize os registros de atividades e eventos.</small></div><button className="outline-action" type="button">Ver logs</button></div></section>
              <div className="settings-save"><button className="primary-action" type="button" disabled title="A API ainda não documenta a atualização das configurações."><Save size={15} /> Salvar alterações</button></div>
            </div>
          </div>
        ) : <section className="admin-card settings-placeholder"><span className="admin-metric-icon purple"><Check size={20} /></span><h2>{tab}</h2><p>As opções de {tab.toLowerCase()} serão configuradas nesta seção.</p></section>}
      </div>
    </section>
  );
}

function SwitchField({ label, description, checked, onChange }) {
  return <label className="switch-field"><span><strong>{label}</strong><small>{description}</small></span><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} /><i /></label>;
}
