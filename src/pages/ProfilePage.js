import { useCallback, useState } from "react";
import { BarChart3, Camera, History, LockKeyhole, Mail, Phone, Settings, ShieldCheck, Star, UserRound } from "lucide-react";
import ApiFeedback from "../components/api/ApiFeedback";
import useApiResource from "../hooks/useApiResource";
import { finityApi } from "../services/finityApi";
import { getSession } from "../services/auth";
import { asArray, formatDate, lookupName } from "../utils/finance";

function loadProfileData({ signal }) {
  return Promise.all([finityApi.users({ signal }), finityApi.profiles({ signal })])
    .then(([users, profiles]) => ({ users, profiles }));
}

export default function ProfilePage() {
  const loader = useCallback(loadProfileData, []);
  const { data, loading, error, reload } = useApiResource(loader);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [reports, setReports] = useState(true);
  const session = getSession();
  const users = asArray(data?.users);
  const user = users.find((item) => String(item.id) === String(session?.idUsuario)) || users[0];
  const role = lookupName(data?.profiles, user?.idPerfil, "Perfil não informado");

  return (
    <section className="admin-page profile-page">
      <div className="admin-page-heading"><div><h1>Perfil do Usuário</h1><p>Gerencie suas informações pessoais e preferências na plataforma.</p></div></div>
      <ApiFeedback loading={loading} error={error} onRetry={reload} />
      <div className="profile-overview">
        <section className="admin-card profile-person"><div className="profile-photo">{user?.nome?.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "—"}<button type="button" aria-label="Alterar foto" disabled><Camera size={13} /></button></div><div><h2>{user?.nome || "—"}</h2><p>{role}</p><span className={`admin-badge status-${user?.ativo ? "ativo" : "inativo"}`}>● {user?.ativo ? "Ativo" : "Inativo"}</span><small><Mail size={14} /> {user?.email || "—"}</small><small><Phone size={14} /> Telefone não informado pela API</small></div></section>
        <div className="profile-stats"><ProfileStat icon={BarChart3} label="Último acesso" value="—" note="Campo não disponível na API" tone="purple" /><ProfileStat icon={ShieldCheck} label="Conta criada em" value={formatDate(user?.dataCadastro)} note="Data retornada pela API" tone="green" /><ProfileStat icon={Star} label="Perfil" value={role} note="Permissões do perfil" tone="purple" /></div>
      </div>
      <div className="profile-sections">
        <section className="admin-card profile-info-card"><h2><UserRound size={18} /> Informações Pessoais</h2><p className="admin-subtitle">Dados carregados da API. A API ainda não documenta atualização de usuário.</p><form className="profile-form"><label>Nome completo<input value={user?.nome || ""} readOnly /></label><label>E-mail<input type="email" value={user?.email || ""} readOnly /></label><label>Telefone<input value="Não informado" readOnly /></label><label>Perfil<input value={role} readOnly /></label><button className="primary-action profile-save" type="button" disabled>Editar indisponível</button></form></section>
        <section className="admin-card profile-preferences"><h2><Settings size={18} /> Preferências</h2><p className="admin-subtitle">Estas preferências ficam locais até existir uma rota de configurações pessoais.</p><label>Idioma<select defaultValue="Português (Brasil)"><option>Português (Brasil)</option><option>English</option></select></label><label>Tema<select defaultValue="Claro"><option>Claro</option><option>Escuro</option></select></label><SwitchField label="Notificações por e-mail" description="Preferência local do navegador." checked={emailAlerts} onChange={setEmailAlerts} /><SwitchField label="Relatórios automáticos" description="Preferência local do navegador." checked={reports} onChange={setReports} /></section>
        <section className="admin-card profile-password"><h2><LockKeyhole size={18} /> Alterar Senha</h2><p className="admin-subtitle">A coleção da API não documenta uma rota de alteração de senha.</p><div className="profile-password-fields"><label>Senha atual *<input type="password" placeholder="Digite sua senha atual" disabled /></label><label>Nova senha *<input type="password" placeholder="Digite sua nova senha" disabled /></label><label>Confirmar nova senha *<input type="password" placeholder="Confirme sua nova senha" disabled /></label></div><button className="outline-action" type="button" disabled><LockKeyhole size={14} /> Rota indisponível</button></section>
        <section className="admin-card profile-activity"><h2><History size={18} /> Atividades Recentes</h2><p className="admin-subtitle">O endpoint atual de usuários não retorna histórico de atividade.</p><div className="profile-timeline"><p><i /><span><strong>Cadastro</strong><small>{formatDate(user?.dataCadastro)}</small></span></p></div></section>
      </div>
    </section>
  );
}

function ProfileStat({ icon: Icon, label, value, note, tone }) {
  return <article className="admin-card profile-stat"><span className={`admin-metric-icon ${tone}`}><Icon size={20} /></span><div><small>{label}</small><strong>{value || "—"}</strong><span>{note}</span></div></article>;
}

function SwitchField({ label, description, checked, onChange }) {
  return <label className="switch-field"><span><strong>{label}</strong><small>{description}</small></span><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} /><i /></label>;
}
