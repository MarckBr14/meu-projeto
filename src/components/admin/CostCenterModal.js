
import { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  LoaderCircle,
} from "lucide-react";

import Modal from "../ui/Modal";

const INITIAL_FORM = {
  nome: "",
  descricao: "",
  ativo: true,
};

const FORM_ID = "cost-center-form";

export default function CostCenterModal({
  open,
  costCenter,
  onClose,
  onSave,
}) {
  const isEditing = Boolean(costCenter);

  const [form, setForm] = useState(INITIAL_FORM);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;

    setForm({
      nome: costCenter?.nome ?? "",
      descricao: costCenter?.descricao ?? "",
      ativo: costCenter?.ativo ?? true,
    });

    setError("");
  }, [open, costCenter]);

  function handleChange(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (loading) return;

    const nome = form.nome.trim();
    const descricao = form.descricao.trim();

    if (!nome) {
      setError("Informe o nome do centro de custo.");
      return;
    }

    if (nome.length > 100) {
      setError("O nome deve possuir até 100 caracteres.");
      return;
    }

    if (descricao.length > 300) {
      setError(
        "A descrição deve possuir até 300 caracteres."
      );
      return;
    }

    setLoading(true);
    setError("");

    try {
      await onSave({
        nome,
        descricao: descricao || null,
        ativo: form.ativo,
      });

      onClose();
    } catch (err) {
      setError(
        err.message ||
          "Não foi possível salvar o centro de custo."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      open={open}
      title={
        isEditing
          ? "Editar centro de custo"
          : "Novo centro de custo"
      }
      description={
        isEditing
          ? "Atualize as informações do centro de custo."
          : "Organize os custos da sua empresa por áreas ou departamentos."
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
            form={FORM_ID}
            className="finity-btn finity-btn-primary"
            disabled={loading}
          >
            {loading ? (
              <LoaderCircle
                size={16}
                className="finity-spin"
              />
            ) : (
              <Check size={16} />
            )}

            {loading
              ? "Salvando..."
              : isEditing
                ? "Salvar alterações"
                : "Criar centro de custo"}
          </button>
        </>
      }
    >
      <form
        id={FORM_ID}
        className="finity-form"
        onSubmit={handleSubmit}
      >
        {error && (
          <div
            className="finity-form-error"
            role="alert"
          >
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <div className="finity-field">
          <label htmlFor="cost-center-name">
            Nome do centro de custo <span>*</span>
          </label>

          <input
            id="cost-center-name"
            type="text"
            placeholder="Ex.: Tecnologia, Marketing..."
            value={form.nome}
            onChange={(event) =>
              handleChange("nome", event.target.value)
            }
            maxLength={100}
            disabled={loading}
            required
          />
        </div>

        <div className="finity-field">
          <label htmlFor="cost-center-description">
            Descrição <small>(opcional)</small>
          </label>

          <textarea
            id="cost-center-description"
            placeholder="Descreva a finalidade deste centro de custo..."
            value={form.descricao}
            onChange={(event) =>
              handleChange(
                "descricao",
                event.target.value
              )
            }
            rows={4}
            maxLength={300}
            disabled={loading}
          />

          <span className="finity-character-count">
            {form.descricao.length}/300 caracteres
          </span>
        </div>

        {isEditing && (
          <label className="finity-switch-field">
            <div>
              <strong>Centro de custo ativo</strong>

              <small>
                Permitir a utilização em novas
                movimentações financeiras.
              </small>
            </div>

            <input
              type="checkbox"
              role="switch"
              checked={form.ativo}
              onChange={(event) =>
                handleChange(
                  "ativo",
                  event.target.checked
                )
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
