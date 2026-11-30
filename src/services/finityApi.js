
import { api } from "./api";

export const finityApi = {
  // Dashboard
  dashboard: (options) =>
    api.get("/api/dashboard", options),

  // Usuários
  users: (options) =>
    api.get("/api/usuarios", options),

  createUser: (data, options) =>
    api.post("/api/usuarios", data, options),

  updateUser: (id, data, options) =>
    api.put(`/api/usuarios/${id}`, data, options),

  // Categorias
  categories: (options) =>
    api.get("/api/categorias", options),

  createCategory: (data, options) =>
    api.post("/api/categorias", data, options),

  updateCategory: (id, data, options) =>
    api.put(`/api/categorias/${id}`, data, options),

  // Centros de custo
  costCenters: (options) =>
    api.get("/api/centros-custo", options),

  createCostCenter: (data, options) =>
    api.post("/api/centros-custo", data, options),

  updateCostCenter: (id, data, options) =>
    api.put(`/api/centros-custo/${id}`, data, options),

  // ============================================
  // CONTAS A PAGAR
  // ============================================

  payables: (options) =>
    api.get("/api/contas-pagar", options),

  payable: (id, options) =>
    api.get(`/api/contas-pagar/${id}`, options),

  createPayable: (data, options) =>
    api.post("/api/contas-pagar", data, options),

  updatePayable: (id, data, options) =>
    api.put(`/api/contas-pagar/${id}`, data, options),

  // Contas a receber
  receivables: (options) =>
    api.get("/api/contas-receber", options),

  receivable: (id, options) =>
    api.get(`/api/contas-receber/${id}`, options),

  // Movimentações
  movements: (options) =>
    api.get("/api/movimentacoes", options),

  movement: (id, options) =>
    api.get(`/api/movimentacoes/${id}`, options),

  // Empresas
  companies: (options) =>
    api.get("/api/empresas", options),

  // Perfis
  profiles: (options) =>
    api.get("/api/perfis", options),
};
