import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowDown,
  ArrowUp,
  CalendarDays,
  Check,
  CloudUpload,
  FileText,
  Lightbulb,
  Wallet,
} from "lucide-react";
import "../styles/forms.css";
import ApiFeedback from "../components/api/ApiFeedback";
import useApiResource from "../hooks/useApiResource";
import { finityApi } from "../services/finityApi";
import { asArray } from "../utils/finance";

const money = (value) =>
  Number(value || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

export default function NewTransactionPage() {
  const loader = useCallback(({ signal }) => Promise.all([
    finityApi.categories({ signal }),
    finityApi.costCenters({ signal }),
  ]).then(([categories, centers]) => ({ categories, centers })), []);
  const { data, loading, error, reload } = useApiResource(loader);
  const [type, setType] = useState("Entrada");
  const [value, setValue] = useState("");
  const [date, setDate] = useState("2026-09-01");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [fileName, setFileName] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
  }
  const categories = asArray(data?.categories).filter((item) => item.ativo && (type === "Entrada" ? item.tipo === "RECEITA" : item.tipo === "DESPESA"));
  const centers = asArray(data?.centers).filter((item) => item.ativo !== false);
  const selectedCategory = categories.find((item) => String(item.id) === String(category));

  return (
    <section className="form-page">
      <div className="form-page-heading">
        <div>
          <h1>Nova Movimentação</h1>
          <p>Registre uma nova entrada ou saída no seu fluxo financeiro.</p>
        </div>

        <div className="form-heading-actions">
          <Link className="secondary-action" to="/movimentacoes">
            <ArrowLeft size={15} /> Voltar
          </Link>
          <button className="primary-action" form="transaction-form" type="submit" disabled>
            <Check size={15} /> Salvar (rota não documentada)
          </button>
        </div>
      </div>

      <div className="new-transaction-grid">
        <form
          id="transaction-form"
          className="form-card transaction-form"
          onSubmit={handleSubmit}
        >
          <ApiFeedback loading={loading} error={error} onRetry={reload} />
          <section className="form-section">
            <h2>Tipo de movimentação</h2>
            <p className="form-hint">Selecione se será uma entrada ou saída.</p>

            <div className="type-choice">
              {["Entrada", "Saída"].map((option) => (
                <button
                  className={`type-option ${type === option ? "selected" : ""} ${option === "Entrada" ? "income" : "expense"}`}
                  key={option}
                  onClick={() => setType(option)}
                  type="button"
                >
                  <span className="type-option-icon">
                    {option === "Entrada" ? (
                      <ArrowUp size={20} />
                    ) : (
                      <ArrowDown size={20} />
                    )}
                  </span>
                  <span>
                    <strong>{option}</strong>
                    <small>
                      {option === "Entrada"
                        ? "Receita, pagamento recebido, etc."
                        : "Despesa, pagamento, etc."}
                    </small>
                  </span>
                  <i className="choice-radio" />
                </button>
              ))}
            </div>
          </section>

          <section className="form-section">
            <h2>Informações principais</h2>
            <p className="form-hint">Preencha os dados da movimentação.</p>

            <div className="form-fields">
              <label>
                Valor <b>*</b>
                <div className="input-with-icon">
                  <Wallet size={15} />
                  <span>R$</span>
                  <input
                    required
                    min="0.01"
                    step="0.01"
                    type="number"
                    value={value}
                    onChange={(event) => setValue(event.target.value)}
                    placeholder="0,00"
                  />
                </div>
              </label>

              <label>
                Data <b>*</b>
                <div className="input-with-icon">
                  <CalendarDays size={15} />
                  <input
                    required
                    type="date"
                    value={date}
                    onChange={(event) => setDate(event.target.value)}
                  />
                </div>
              </label>

              <label>
                Categoria <b>*</b>
                <select
                  required
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                >
                  <option value="">Selecione uma categoria</option>
                  {categories.map((item) => <option value={item.id} key={item.id}>{item.nome}</option>)}
                </select>
              </label>

              <label>
                Centro de custo
                <select defaultValue="" disabled={centers.length === 0}>
                  <option value="">Selecione um centro de custo</option>
                  {centers.map((item) => <option value={item.id} key={item.id}>{item.nome}</option>)}
                </select>
              </label>

              <label>
                Conta
                <select defaultValue="" disabled>
                  <option value="">Selecione uma conta</option>
                </select>
              </label>
            </div>
          </section>

          <section className="form-section">
            <label className="description-label">
              Descrição
              <span>Informe uma breve descrição sobre a movimentação.</span>
              <textarea
                maxLength={255}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Ex: Pagamento de fornecedor, venda de serviço, etc."
              />
              <small className="character-count">{description.length}/255</small>
            </label>
          </section>

          <section className="form-section">
            <label className="description-label">
              Anexos (opcional)
              <span>Adicione comprovantes ou documentos relacionados.</span>
            </label>

            <label className="upload-area">
              <CloudUpload size={20} />
              <strong>
                {fileName || "Clique para anexar ou arraste um arquivo aqui"}
              </strong>
              <span>PDF, JPG, PNG (máx. 5MB)</span>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(event) =>
                  setFileName(event.target.files?.[0]?.name || "")
                }
              />
            </label>
          </section>
        </form>

        <aside className="form-aside">
          <section className="form-card preview-card">
            <h2>Resumo da movimentação</h2>
            <p className="form-hint">Confira as informações antes de salvar.</p>

            <div className="preview-summary">
              <div className={`preview-type ${type === "Entrada" ? "income" : "expense"}`}>
                {type === "Entrada" ? <ArrowUp size={18} /> : <ArrowDown size={18} />}
                <span>
                  <small>Tipo</small>
                  <strong>{type}</strong>
                </span>
              </div>

              <div><small>Valor</small><strong>{money(value)}</strong></div>
              <div><small>Data</small><strong>{date ? new Date(`${date}T12:00:00`).toLocaleDateString("pt-BR") : "—"}</strong></div>
              <div><small>Categoria</small><strong>{selectedCategory?.nome || "Selecione uma categoria"}</strong></div>
            </div>
            <p className="form-hint">A coleção recebida não documenta o endpoint de criação de movimentações; o salvamento ficará habilitado quando a rota estiver disponível.</p>
          </section>

          <section className="form-card tips-card">
            <h2><Lightbulb size={17} /> Dicas</h2>
            <p className="form-hint">Dúvidas rápidas para te ajudar:</p>
            <ul>
              <li><FileText size={14} /> Use categorias para organizar melhor suas finanças.</li>
              <li><FileText size={14} /> O centro de custo ajuda a analisar por área ou projeto.</li>
              <li><FileText size={14} /> Sempre adicione uma descrição clara.</li>
              <li><FileText size={14} /> Anexe o comprovante da movimentação, se possível.</li>
            </ul>
          </section>
        </aside>
      </div>
    </section>
  );
}
