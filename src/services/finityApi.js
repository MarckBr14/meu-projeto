import { api } from "./api";
import { getSession } from "./auth";

// ============================================
// FUNÇÕES AUXILIARES
// ============================================

function isValidId(value) {
  const id = Number(value);

  return (
    Number.isSafeInteger(id) &&
    id > 0 &&
    id <= 2147483647
  );
}

function isValidDate(value) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const date = new Date(
    `${value}T00:00:00Z`
  );

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

// ============================================
// VALIDAÇÃO DA SESSÃO
// ============================================

function getAuthenticatedSession() {
  const session = getSession();

  if (!session?.token) {
    throw new Error(
      "Sua sessão expirou. Faça login novamente."
    );
  }

  const idEmpresa = Number(
    session.idEmpresa
  );

  const idUsuario = Number(
    session.idUsuario
  );

  if (!isValidId(idEmpresa)) {
    throw new Error(
      "Não foi possível identificar a empresa da sessão."
    );
  }

  if (!isValidId(idUsuario)) {
    throw new Error(
      "Não foi possível identificar o usuário da sessão."
    );
  }

  return {
    idEmpresa,
    idUsuario,
  };
}

// ============================================
// TRATAMENTO DE ERROS FINANCEIROS
// ============================================

async function financialRequest(request) {
  try {
    return await request();

  } catch (error) {
    if (error?.name === "AbortError") {
      throw error;
    }

    if (error?.status === 401) {
      throw new Error(
        "Sua sessão expirou. Faça login novamente."
      );
    }

    if (error?.status === 403) {
      throw new Error(
        "Você não tem permissão para realizar esta operação."
      );
    }

    const message =
      error?.payload?.mensagem;

    if (
      typeof message === "string" &&
      message.trim()
    ) {
      error.message = message;
    }

    throw error;
  }
}

// ============================================
// VALIDAÇÃO DE VALORES FINANCEIROS
// ============================================

function validateFinancialAmount(value) {
  const amount = Number(value);

  const cents = Math.round(
    amount * 100
  );

  if (
    !Number.isFinite(amount) ||
    !Number.isSafeInteger(cents) ||
    cents <= 0 ||
    Math.abs(amount - cents / 100) >
      0.0000001
  ) {
    throw new Error(
      "Informe um valor financeiro válido."
    );
  }

  return cents / 100;
}

// ============================================
// VALIDAÇÃO DE CATEGORIA E CENTRO DE CUSTO
// ============================================

function validateFinancialRelations(data) {
  const idCategoria = Number(
    data?.idCategoria
  );

  if (!isValidId(idCategoria)) {
    throw new Error(
      "Categoria inválida."
    );
  }

  const idCentroCusto =
    data?.idCentroCusto === null ||
    data?.idCentroCusto === undefined ||
    data?.idCentroCusto === ""
      ? null
      : Number(data.idCentroCusto);

  if (
    idCentroCusto !== null &&
    !isValidId(idCentroCusto)
  ) {
    throw new Error(
      "Centro de custo inválido."
    );
  }

  return {
    idCategoria,
    idCentroCusto,
  };
}

// ============================================
// CONSULTA DE HISTÓRICO FINANCEIRO
// ============================================

async function loadFinancialHistory(
  endpoint,
  accountId,
  options
) {
  const { idEmpresa } =
    getAuthenticatedSession();

  if (!isValidId(accountId)) {
    throw new Error(
      "Identificação da conta inválida."
    );
  }

  const params = new URLSearchParams({
    idEmpresa: String(idEmpresa),
  });

  const response = await financialRequest(
    () =>
      api.get(
        `${endpoint}/conta/${Number(accountId)}?${params.toString()}`,
        options
      )
  );

  if (!Array.isArray(response)) {
    throw new Error(
      "A API retornou um histórico em formato inesperado."
    );
  }

  return response;
}

// ============================================
// CONSULTAS DO DASHBOARD
// ============================================

async function loadDashboardResource({
  endpoint,
  expectedType,
  resourceName,
  options,
}) {
  getAuthenticatedSession();

  const response = await financialRequest(
    () =>
      api.get(
        endpoint,
        options
      )
  );

  const isObject = (value) =>
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value);

  const isValidResponse =
    expectedType === "array"
      ? Array.isArray(response) &&
        response.every(isObject)
      : isObject(response);

  if (!isValidResponse) {
    throw new Error(
      `A API retornou um formato inválido para ${resourceName}.`
    );
  }

  return response;
}

// ============================================
// SERVIÇOS DA API FINITY
// ============================================

export const finityApi = {

  // ==========================================
  // DASHBOARD
  // ==========================================

  // Resumo financeiro da empresa.

  dashboard: (options) =>
    loadDashboardResource({
      endpoint: "/api/dashboard",

      expectedType: "object",

      resourceName: "o resumo financeiro",

      options,
    }),

  // Despesas agrupadas por categoria.

  dashboardExpenseCategories: (options) =>
    loadDashboardResource({
      endpoint:
        "/api/dashboard/despesas-por-categoria",

      expectedType: "array",

      resourceName: "as despesas por categoria",

      options,
    }),

  // Últimas movimentações financeiras.

  dashboardRecentMovements: (options) =>
    loadDashboardResource({
      endpoint:
        "/api/dashboard/movimentacoes-recentes",

      expectedType: "array",

      resourceName: "as movimentações recentes",

      options,
    }),

  // Evolução financeira por data.

  dashboardCashFlow: (options) =>
    loadDashboardResource({
      endpoint:
        "/api/dashboard/fluxo-de-caixa",

      expectedType: "array",

      resourceName: "o fluxo de caixa",

      options,
    }),

  // ==========================================
  // USUÁRIOS
  // ==========================================

  users: (options) =>
    api.get(
      "/api/usuarios",
      options
    ),

  createUser: (data, options) =>
    api.post(
      "/api/usuarios",
      data,
      options
    ),

  updateUser: (id, data, options) =>
    api.put(
      `/api/usuarios/${id}`,
      data,
      options
    ),

  // ==========================================
  // CATEGORIAS
  // ==========================================

  categories: (options) =>
    api.get(
      "/api/categorias",
      options
    ),

  createCategory: (data, options) =>
    api.post(
      "/api/categorias",
      data,
      options
    ),

  updateCategory: (id, data, options) =>
    api.put(
      `/api/categorias/${id}`,
      data,
      options
    ),

  // ==========================================
  // CENTROS DE CUSTO
  // ==========================================

  costCenters: (options) =>
    api.get(
      "/api/centros-custo",
      options
    ),

  createCostCenter: (data, options) =>
    api.post(
      "/api/centros-custo",
      data,
      options
    ),

  updateCostCenter: (id, data, options) =>
    api.put(
      `/api/centros-custo/${id}`,
      data,
      options
    ),

  // ==========================================
  // CONTAS A PAGAR
  // ==========================================

  payables: (options) =>
    api.get(
      "/api/contas-pagar",
      options
    ),

  payable: (id, options) =>
    api.get(
      `/api/contas-pagar/${id}`,
      options
    ),

  createPayable: (data, options) =>
    api.post(
      "/api/contas-pagar",
      data,
      options
    ),

  updatePayable: (id, data, options) =>
    api.put(
      `/api/contas-pagar/${id}`,
      data,
      options
    ),

  // ==========================================
  // PAGAMENTOS
  // ==========================================

  payments: (idContaPagar, options) =>
    loadFinancialHistory(
      "/api/pagamentos",
      idContaPagar,
      options
    ),

  registerPayment: async (
    idContaPagar,
    data,
    options
  ) => {
    const {
      idEmpresa,
      idUsuario,
    } = getAuthenticatedSession();

    if (!isValidId(idContaPagar)) {
      throw new Error(
        "Identificação da conta a pagar inválida."
      );
    }

    const {
      idCategoria,
      idCentroCusto,
    } = validateFinancialRelations(data);

    const valorPago =
      validateFinancialAmount(
        data?.valorPago
      );

    const dataPagamento =
      data?.dataPagamento;

    if (!isValidDate(dataPagamento)) {
      throw new Error(
        "Informe uma data de pagamento válida."
      );
    }

    const payload = {
      idEmpresa,

      idContaPagar: Number(
        idContaPagar
      ),

      idCategoria,

      idUsuario,

      valorPago,

      dataPagamento,
    };

    if (idCentroCusto !== null) {
      payload.idCentroCusto =
        idCentroCusto;
    }

    return financialRequest(
      () =>
        api.post(
          "/api/pagamentos",
          payload,
          options
        )
    );
  },

  // ==========================================
  // CONTAS A RECEBER
  // ==========================================

  receivables: async (options) => {
    const response =
      await financialRequest(
        () =>
          api.get(
            "/api/contas-receber",
            options
          )
      );

    if (!Array.isArray(response)) {
      throw new Error(
        "A API retornou uma lista de contas inválida."
      );
    }

    return response;
  },

  receivable: (id, options) =>
    financialRequest(
      () =>
        api.get(
          `/api/contas-receber/${id}`,
          options
        )
    ),

  createReceivable: async (
    data,
    options
  ) => {
    const { idEmpresa } =
      getAuthenticatedSession();

    const {
      idCategoria,
      idCentroCusto,
    } = validateFinancialRelations(data);

    const descricao = String(
      data?.descricao ?? ""
    ).trim();

    if (!descricao) {
      throw new Error(
        "Informe a descrição da conta."
      );
    }

    const valorOriginal =
      validateFinancialAmount(
        data?.valorOriginal
      );

    const dataEmissao =
      data?.dataEmissao;

    const dataVencimento =
      data?.dataVencimento;

    if (!isValidDate(dataEmissao)) {
      throw new Error(
        "Informe uma data de emissão válida."
      );
    }

    if (!isValidDate(dataVencimento)) {
      throw new Error(
        "Informe uma data de vencimento válida."
      );
    }

    if (dataVencimento < dataEmissao) {
      throw new Error(
        "O vencimento não pode ser anterior à emissão."
      );
    }

    const payload = {
      idEmpresa,

      idCategoria,

      tipoCategoria: "RECEITA",

      idCentroCusto,

      descricao,

      valorOriginal,

      dataEmissao,

      dataVencimento,
    };

    return financialRequest(
      () =>
        api.post(
          "/api/contas-receber",
          payload,
          options
        )
    );
  },

  async updateReceivable(
    id,
    data,
    options = {}
  ) {
    const accountId = Number(id);

    if (!isValidId(accountId)) {
      throw new Error(
        "Identificação da conta inválida."
      );
    }

    const payload = {
      idCategoria: Number(
        data.idCategoria
      ),

      tipoCategoria: "RECEITA",

      idCentroCusto:
        data.idCentroCusto === null ||
        data.idCentroCusto === undefined ||
        data.idCentroCusto === ""
          ? null
          : Number(data.idCentroCusto),

      descricao: String(
        data.descricao ?? ""
      ).trim(),

      valorOriginal: Number(
        data.valorOriginal
      ),

      dataEmissao:
        data.dataEmissao,

      dataVencimento:
        data.dataVencimento,
    };

    return api.put(
      `/api/contas-receber/${accountId}`,
      payload,
      options
    );
  },

  // ==========================================
  // RECEBIMENTOS
  // ==========================================

  receipts: (idContaReceber, options) =>
    loadFinancialHistory(
      "/api/recebimentos",
      idContaReceber,
      options
    ),

  registerReceipt: async (
    idContaReceber,
    data,
    options
  ) => {
    const {
      idEmpresa,
      idUsuario,
    } = getAuthenticatedSession();

    if (!isValidId(idContaReceber)) {
      throw new Error(
        "Identificação da conta a receber inválida."
      );
    }

    const {
      idCategoria,
      idCentroCusto,
    } = validateFinancialRelations(data);

    const valorRecebido =
      validateFinancialAmount(
        data?.valorRecebido
      );

    const dataRecebimento =
      data?.dataRecebimento;

    if (!isValidDate(dataRecebimento)) {
      throw new Error(
        "Informe uma data de recebimento válida."
      );
    }

    const payload = {
      idEmpresa,

      idContaReceber: Number(
        idContaReceber
      ),

      idCategoria,

      idCentroCusto,

      idUsuario,

      valorRecebido,

      dataRecebimento,
    };

    return financialRequest(
      () =>
        api.post(
          "/api/recebimentos",
          payload,
          options
        )
    );
  },

  // ==========================================
  // MOVIMENTAÇÕES FINANCEIRAS
  // ==========================================

  movements: (options) =>
    api.get(
      "/api/movimentacoes",
      options
    ),

  movement: (id, options) =>
    api.get(
      `/api/movimentacoes/${id}`,
      options
    ),

  // ==========================================
  // EMPRESAS
  // ==========================================

  companies: (options) =>
    api.get(
      "/api/empresas",
      options
    ),

  // ==========================================
  // PERFIS DE ACESSO
  // ==========================================

  profiles: (options) =>
    api.get(
      "/api/perfis",
      options
    ),
};