import { useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowDown, ArrowLeft, ArrowUp, Building2, CalendarDays, CheckCircle2, CreditCard, Ellipsis, FileText, Pencil, Power, Printer, Tag } from "lucide-react";
import ApiFeedback from "../components/api/ApiFeedback";
import useApiResource from "../hooks/useApiResource";
import { finityApi } from "../services/finityApi";
import { asArray, formatCurrency, formatDate, lookupName, normalizedType } from "../utils/finance";
import "../styles/forms.css";

export default function TransactionDetailsPage() {
  const { id } = useParams();
  const loader = useCallback(({ signal }) => Promise.all([
    finityApi.movement(id, { signal }),
    finityApi.categories({ signal }),
    finityApi.costCenters({ signal }),
  ]).then(([movement, categories, centers]) => ({ movement, categories, centers })), [id]);
  const { data, loading, error, reload } = useApiResource(loader);
  const transaction = data?.movement;
  const type = normalizedType(transaction?.tipo);
  const category = lookupName(data?.categories, transaction?.idCategoria);
  const center = lookupName(data?.centers, transaction?.idCentroCusto);
  const date = formatDate(transaction?.dataMovimentacao);
  const state = transaction?.cancelada ? "Cancelada" : "Concluída";

  return (
    <section className="detail-page">
      <div className="form-page-heading"><div><h1>Detalhes da Movimentação</h1><p>Visualize as informações retornadas pela API para esta movimentação.</p></div><div className="form-heading-actions"><Link className="secondary-action" to="/movimentacoes"><ArrowLeft size={15} /> Voltar</Link><button className="primary-action" type="button" disabled><Pencil size={14} /> Editar</button><button className="secondary-action detail-more" type="button" aria-label="Mais opções" disabled><Ellipsis size={17} /></button></div></div>
      <ApiFeedback loading={loading} error={error} onRetry={reload} />
      {transaction && <div className="detail-grid">
        <div className="detail-main">
          <section className="form-card detail-hero"><div className={`detail-type-icon ${type === "Entrada" ? "income" : "expense"}`}>{type === "Entrada" ? <ArrowUp size={24} /> : <ArrowDown size={24} />}</div><div className="detail-hero-value"><span className={type === "Entrada" ? "type-income" : "type-expense"}>{type}</span><strong>{formatCurrency(transaction.valor)}</strong><div className="detail-date"><CalendarDays size={14} /> {date}<span className={`table-status ${transaction.cancelada ? "overdue" : "complete"}`}>{state}</span></div></div><div className="detail-hero-meta"><span><Tag size={13} /> Categoria</span><strong>{category}</strong><small>{type}</small></div><div className="detail-hero-meta"><span><Building2 size={13} /> Centro de custo</span><strong>{center}</strong><small>Vínculo retornado pela API</small></div><div className="detail-hero-meta"><span><CreditCard size={13} /> Conta</span><strong>Não informado</strong><small>Campo não disponível neste endpoint</small></div></section>
          <section className="form-card detail-information"><h2>Informações da Movimentação</h2><div className="detail-fields"><div><small>Descrição</small><strong>{transaction.descricao || "—"}</strong></div><div><small>Valor</small><strong>{formatCurrency(transaction.valor)}</strong></div><div><small>Tipo</small><span className={type === "Entrada" ? "type-income" : "type-expense"}>{type === "Entrada" ? <ArrowUp size={14} /> : <ArrowDown size={14} />} {type}</span></div><div><small>Data</small><strong><CalendarDays size={14} /> {date}</strong></div><div><small>Categoria</small><strong>{category}</strong></div><div><small>Centro de custo</small><strong>{center}</strong></div><div><small>Conta</small><strong>Não informado pela API</strong></div><div><small>Usuário</small><strong>{transaction.idUsuario ?? "—"}</strong></div></div><div className="detail-note"><FileText size={14} /><div><small>Observações</small><p>O endpoint de movimentações não retorna observações.</p></div></div></section>
          <section className="form-card detail-attachments"><h2>Anexos</h2><p className="form-hint">O endpoint atual não retorna arquivos anexados.</p><div className="attachment-empty"><FileText size={20} /><span>Nenhum anexo disponível</span></div><div className="detail-info-banner"><CheckCircle2 size={14} /> {transaction.cancelada ? "Esta movimentação está cancelada." : `Movimentação carregada da API em ${date}.`}</div></section>
        </div>
        <aside className="detail-aside"><section className="form-card quick-actions"><h2>Ações rápidas</h2><button type="button" disabled><Pencil size={16} /><span><strong>Editar movimentação</strong><small>Rota de atualização ainda não documentada.</small></span></button><button type="button" disabled><Power size={16} /><span><strong>Cancelar movimentação</strong><small>Rota de cancelamento ainda não documentada.</small></span></button><button type="button" disabled><Printer size={16} /><span><strong>Gerar comprovante</strong><small>Rota de comprovante não disponível.</small></span></button></section><section className="form-card history-card"><h2>Histórico</h2><div className="history-item"><span><CheckCircle2 size={13} /></span><div><strong>Movimentação registrada</strong><small>{formatDate(transaction.dataCadastro)}<br />Usuário ID: {transaction.idUsuario ?? "—"}</small></div></div><p className="admin-subtitle">A API não fornece outros eventos de histórico.</p></section></aside>
      </div>}
    </section>
  );
}
