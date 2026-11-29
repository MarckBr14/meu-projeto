export function asArray(value) {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.items)) return value.items;
  if (Array.isArray(value?.data)) return value.data;
  return value ? [value] : [];
}

export function toAmount(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

export function formatCurrency(value) {
  return toAmount(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function formatDate(value) {
  if (!value) return "—";
  const date = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T12:00:00`)
    : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("pt-BR");
}

export function dateValue(value) {
  if (!value) return null;
  const date = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T12:00:00`)
    : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function normalizedType(value) {
  const type = String(value || "").toUpperCase();
  if (type.includes("RECEITA") || type.includes("ENTRADA")) return "Entrada";
  if (type.includes("DESPESA") || type.includes("SAIDA") || type.includes("SAÍDA")) return "Saída";
  return value || "—";
}

export function lookupName(items, id, fallback = "—") {
  const found = asArray(items).find((item) => String(item.id) === String(id));
  return found?.nome || found?.name || fallback;
}

export function accountStatus(account, kind) {
  if (account.cancelada) return "Cancelada";
  const state = String(account.situacao || "").toLowerCase();
  if (kind === "payable" && state.includes("paga")) return "Paga";
  if (kind === "receivable" && state.includes("recebida")) return "Recebida";
  if (state.includes("parcial")) return "Parcial";

  const due = dateValue(account.dataVencimento);
  if (!due) return account.situacao || "Pendente";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Math.ceil((due.getTime() - today.getTime()) / 86400000);
  if (days < 0 && toAmount(account.saldoPendente) > 0) return "Vencida";
  if (days <= 7) return days === 0 ? "Vence hoje" : `Vence em ${days} dia${days === 1 ? "" : "s"}`;
  return `A vencer (${days} dias)`;
}
