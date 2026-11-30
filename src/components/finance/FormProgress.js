import {
  ListChecks,
  CheckCircle2,
  Info,
} from "lucide-react";

// ============================================
// FINITY FLOW — FORM PROGRESS
// ============================================

// ============================================
// CONFIGURAÇÃO DO PROGRESSO
// ============================================

function getProgressState(completed, total) {
  const totalFields =
    Number.isSafeInteger(total) && total > 0
      ? total
      : 0;

  const completedFields =
    Number.isSafeInteger(completed)
      ? Math.min(
          Math.max(completed, 0),
          totalFields
        )
      : 0;

  const percentage =
    totalFields > 0
      ? Math.floor(
          (completedFields / totalFields) * 100
        )
      : 0;

  const isComplete =
    totalFields > 0 &&
    completedFields === totalFields;

  return {
    totalFields,
    completedFields,
    percentage,
    isComplete,
  };
}

// ============================================
// CABEÇALHO DO PROGRESSO
// ============================================

function ProgressHeader({
  completed,
  total,
  percentage,
  isComplete,
}) {
  const Icon = isComplete
    ? CheckCircle2
    : ListChecks;

  return (
    <header className="flow-progress-header">
      <div
        className="flow-progress-icon"
        aria-hidden="true"
      >
        <Icon
          size={21}
          strokeWidth={1.8}
        />
      </div>

      <div className="flow-progress-heading">
        <h2>
          {isComplete
            ? "Tudo pronto para validar!"
            : "Preparando sua movimentação"}
        </h2>

        <p>
          {completed} de {total} campos
          obrigatórios preenchidos
        </p>
      </div>

      <strong className="flow-progress-percentage">
        {percentage}%
      </strong>
    </header>
  );
}

// ============================================
// BARRA DE PROGRESSO
// ============================================

function ProgressBar({ percentage }) {
  return (
    <div
      className="flow-progress-track"
      role="progressbar"
      aria-label="Preenchimento do formulário"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percentage}
    >
      <div
        className="flow-progress-fill"
        style={{
          width: `${percentage}%`,
        }}
      />
    </div>
  );
}

// ============================================
// ORIENTAÇÃO AO USUÁRIO
// ============================================

function ProgressMessage({ isComplete }) {
  const Icon = isComplete
    ? CheckCircle2
    : Info;

  return (
    <div
      className="flow-progress-message"
      role="status"
    >
      <Icon
        size={14}
        strokeWidth={1.8}
        aria-hidden="true"
      />

      <p>
        {isComplete
          ? "Revise os dados antes de confirmar."
          : "Preencha os campos obrigatórios para continuar."}
      </p>
    </div>
  );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function FormProgress({
  completed = 0,
  total = 0,
}) {
  const {
    totalFields,
    completedFields,
    percentage,
    isComplete,
  } = getProgressState(completed, total);

  const cardClasses = [
    "flow-progress-card",
    isComplete ? "is-complete" : "",
    "animate-slide-up",
    "animation-delay-2",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <section
      className={cardClasses}
      aria-label="Progresso do preenchimento"
    >
      <ProgressHeader
        completed={completedFields}
        total={totalFields}
        percentage={percentage}
        isComplete={isComplete}
      />

      <ProgressBar
        percentage={percentage}
      />

      <ProgressMessage
        isComplete={isComplete}
      />
    </section>
  );
}