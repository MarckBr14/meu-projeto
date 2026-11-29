import { api } from "./api";

export const finityApi = {
  dashboard: (options) => api.get("/api/dashboard", options),
  users: (options) => api.get("/api/usuarios", options),
  categories: (options) => api.get("/api/categorias", options),
  costCenters: (options) => api.get("/api/centros-custo", options),
  payables: (options) => api.get("/api/contas-pagar", options),
  receivables: (options) => api.get("/api/contas-receber", options),
  movements: (options) => api.get("/api/movimentacoes", options),
  companies: (options) => api.get("/api/empresas", options),
  profiles: (options) => api.get("/api/perfis", options),
  movement: (id, options) => api.get(`/api/movimentacoes/${id}`, options),
  payable: (id, options) => api.get(`/api/contas-pagar/${id}`, options),
  receivable: (id, options) => api.get(`/api/contas-receber/${id}`, options),
};
