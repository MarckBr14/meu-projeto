import { api } from "./api";
import { getSession } from "./auth";

// ============================================
// VALIDAÇÃO DA SESSÃO
// ============================================

function isValidId(value) {
  const id = Number(value);

  return (
    Number.isSafeInteger(id) &&
    id > 0 &&
    id <= 2147483647
  );
}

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
// TRATAMENTO DE ERROS DE PAGAMENTO
// ============================================

async function paymentRequest(request) {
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
// SERVIÇOS DA API FINITY
// ============================================

export const finityApi = {

  // ==========================================
  // DASHBOARD
  // ==========================================

  dashboard: (options) =>
    api.get(
      "/api/dashboard",
      options
    ),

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

  payments: async (idContaPagar, options) => {
    const { idEmpresa } =
      getAuthenticatedSession();

    if (!isValidId(idContaPagar)) {
      throw new Error(
        "Identificação da conta a pagar inválida."
      );
    }

    const params = new URLSearchParams({
      idEmpresa: String(idEmpresa),
    });

    const response = await paymentRequest(
      () =>
        api.get(
          `/api/pagamentos/conta/${Number(idContaPagar)}?${params.toString()}`,
          options
        )
    );

    if (!Array.isArray(response)) {
      throw new Error(
        "A API retornou um histórico em formato inesperado."
      );
    }

    return response;
  },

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

    const idCategoria = Number(
      data?.idCategoria
    );

    if (!isValidId(idCategoria)) {
      throw new Error(
        "Categoria do pagamento inválida."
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

    const valorPago = Number(
      data?.valorPago
    );

    const valorCentavos = Math.round(
      valorPago * 100
    );

    if (
      !Number.isFinite(valorPago) ||
      !Number.isSafeInteger(valorCentavos) ||
      valorCentavos <= 0 ||
      Math.abs(
        valorPago - valorCentavos / 100
      ) > 0.0000001
    ) {
      throw new Error(
        "Informe um valor de pagamento válido."
      );
    }

    const dataPagamento =
      data?.dataPagamento;

    if (
      typeof dataPagamento !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(
        dataPagamento
      )
    ) {
      throw new Error(
        "Informe uma data de pagamento válida."
      );
    }

    const date = new Date(
      `${dataPagamento}T00:00:00Z`
    );

    if (
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !==
        dataPagamento
    ) {
      throw new Error(
        "Informe uma data de pagamento válida."
      );
    }

    // Monta o mesmo contrato utilizado
    // pelo aplicativo mobile.

    const payload = {
      idEmpresa,

      idContaPagar: Number(
        idContaPagar
      ),

      idCategoria,

      idUsuario,

      valorPago:
        valorCentavos / 100,

      dataPagamento,
    };

    // O centro de custo é opcional.

    if (idCentroCusto !== null) {
      payload.idCentroCusto =
        idCentroCusto;
    }

    return paymentRequest(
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

  receivables: (options) =>
    api.get(
      "/api/contas-receber",
      options
    ),

  receivable: (id, options) =>
    api.get(
      `/api/contas-receber/${id}`,
      options
    ),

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