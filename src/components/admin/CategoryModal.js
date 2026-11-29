
import { useEffect, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import Modal from "../ui/Modal";

export default function CategoryModal({
  open,
  category,
  onClose,
  onSave,
}) {
  const isEditing = Boolean(category);

  const [nome, setNome] = useState("");
  const [tipo, setTipo] = useState("DESPESA");
  const [descricao, setDescricao] = useState("");
  const [ativo, setAtivo] = useState(true);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Preenche ou limpa os campos ao abrir o modal.
  useEffect(() => {
    if (!open) return;

    setNome(category?.nome || "");
    setTipo(category?.tipo?.toUpperCase() || "DESPESA");
    setDescricao(category?.descricao || "");
    setAtivo(category?.ativo ?? true);
    setError("");
  }, [open, category]);

  async function handleSubmit(event) {
    event.preventDefault();

    if (loading) return;

    if (nome.trim().length < 2) {
      setError("Informe um nome com pelo menos 2 caracteres.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      await onSave({
        nome: nome.trim(),
        tipo,
        descricao: descricao.trim() || null,
        ativo,
      });

      onClose();
    } catch (err) {
      setError(
        err.message || "Não foi possível salvar a categoria."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      open={open}
      title={isEditing ? "Editar categoria" : "Nova categoria"}
      description={
        isEditing
          ? "Atualize as informações da categoria."
          : "Organize suas receitas e despesas criando uma categoria."
      }
      onClose={onClose}
      loading={loading}
      footer={
        <>
          <button
            type="button"
            className="finity-btn finity-btn-secondary"
            onClick={onClose}
            disabled={loading}
          >
            Cancelar
          </button>

          <button
            type="submit"
            form="category-form"
            className="finity-btn finity-btn-primary"
            disabled={loading}
          >
            {loading ? (
              <LoaderCircle size={16} className="finity-spin" />
            ) : (
              <Check size={16} />
            )}

            {loading
              ? "Salvando..."
              : isEditing
              ? "Salvar alterações"
              : "Salvar categoria"}
          </button>
        </>
      }
    >
      <form
        id="category-form"
        className="finity-form"
        onSubmit={handleSubmit}
      >
        {error && (
          <div className="finity-form-error" role="alert">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {/* NOME */}
        <div className="finity-field">
          <label htmlFor="category-name">
            Nome da categoria <span>*</span>
          </label>

          <input
            id="category-name"
            type="text"
            placeholder="Ex.: Licenças de software"
            value={nome}
            onChange={(event) => setNome(event.target.value)}
            minLength={2}
            maxLength={100}
            required
            disabled={loading}
          />
        </div>

        {/* TIPO */}
        <fieldset className="finity-field finity-fieldset">
          <legend>
            Tipo de categoria <span>*</span>
          </legend>

          <div className="finity-type-options">
            <button
              type="button"
              className={`finity-type-option income ${
                tipo === "RECEITA" ? "selected" : ""
              }`}
              onClick={() => setTipo("RECEITA")}
              aria-pressed={tipo === "RECEITA"}
              disabled={loading || isEditing}
            >
              <ArrowDownLeft size={20} />
              Receita
            </button>

            <button
              type="button"
              className={`finity-type-option expense ${
                tipo === "DESPESA" ? "selected" : ""
              }`}
              onClick={() => setTipo("DESPESA")}
              aria-pressed={tipo === "DESPESA"}
              disabled={loading || isEditing}
            >
              <ArrowUpRight size={20} />
              Despesa
            </button>
          </div>

          <small className="finity-field-hint">
            {isEditing
              ? "O tipo não pode ser alterado após o cadastro."
              : "Escolha como essa categoria será utilizada."}
          </small>
        </fieldset>

        {/* DESCRIÇÃO */}
        <div className="finity-field">
          <label htmlFor="category-description">
            Descrição <small>(opcional)</small>
          </label>

          <textarea
            id="category-description"
            placeholder="Descreva a finalidade da categoria..."
            rows={3}
            maxLength={300}
            value={descricao}
            onChange={(event) =>
              setDescricao(event.target.value)
            }
            disabled={loading}
          />

          <small className="finity-character-count">
            {descricao.length}/300 caracteres
          </small>
        </div>

        {/* STATUS */}
        {isEditing && (
          <label className="finity-switch-field">
            <div>
              <strong>Categoria ativa</strong>
              <small>
                Permitir a utilização em novas movimentações.
              </small>
            </div>

            <input
              type="checkbox"
              role="switch"
              checked={ativo}
              onChange={(event) =>
                setAtivo(event.target.checked)
              }
              disabled={loading}
            />

            <span
              className="finity-switch-track"
              aria-hidden="true"
            />
          </label>
        )}
      </form>
    </Modal>
  );
}
