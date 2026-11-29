
import { api } from "./api";

export const finityApi = {
  // DASHBOARD
  dashboard: (options) =>
    api.get("/api/dashboard", options),

  // USUÁRIOS
  users: (options) =>
    api.get("/api/usuarios", options),

  // CATEGORIAS
  categories: (options) =>
    api.get("/api/categorias", options),

  createCategory: (data, options) =>
    api.post("/api/categorias", data, options),

  updateCategory: (id, data, options) =>
    api.put(`/api/categorias/${id}`, data, options),

  // CENTROS DE CUSTO
  costCenters: (options) =>
    api.get("/api/centros-custo", options),

  // CONTAS A PAGAR
  payables: (options) =>
    api.get("/api/contas-pagar", options),

  payable: (id, options) =>
    api.get(`/api/contas-pagar/${id}`, options),

  // CONTAS A RECEBER
  receivables: (options) =>
    api.get("/api/contas-receber", options),

  receivable: (id, options) =>
    api.get(`/api/contas-receber/${id}`, options),

  // MOVIMENTAÇÕES
  movements: (options) =>
    api.get("/api/movimentacoes", options),

  movement: (id, options) =>
    api.get(`/api/movimentacoes/${id}`, options),

  // EMPRESAS
  companies: (options) =>
    api.get("/api/empresas", options),

  // PERFIS
  profiles: (options) =>
    api.get("/api/perfis", options),
};
