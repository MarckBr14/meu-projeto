
import {
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";

import { useReducedMotion } from "motion/react";

// ============================================
// FINITY SYNC — ESTADOS DA SIMULAÇÃO
// ============================================

export const SYNC_STATES = Object.freeze({
  IDLE: "idle",
  PROCESSING: "processing",
  TRANSMITTING: "transmitting",
  SYNCING: "syncing",
  SUCCESS: "success",
});

// ============================================
// DADOS FINANCEIROS ILUSTRATIVOS
// ============================================

// Valores armazenados em centavos para evitar
// imprecisões nos cálculos financeiros.

export const SYNC_DEMO_DATA = Object.freeze({
  initialBalance: 1250000,
  receiptAmount: 150000,
  description: "Prestação de serviços",
  category: "Receita operacional",
});

// ============================================
// CONFIGURAÇÃO DAS ETAPAS
// ============================================

const SYNC_STEPS = Object.freeze([
  {
    state: SYNC_STATES.PROCESSING,
    duration: 800,
  },
  {
    state: SYNC_STATES.TRANSMITTING,
    duration: 900,
  },
  {
    state: SYNC_STATES.SYNCING,
    duration: 1100,
  },
]);

// ============================================
// INFORMAÇÕES DOS ESTADOS
// ============================================

const STATE_INFORMATION = Object.freeze({
  [SYNC_STATES.IDLE]: {
    label: "Pronto para sincronizar",
    description:
      "Simule um recebimento pelo aplicativo.",
    progress: 0,
  },

  [SYNC_STATES.PROCESSING]: {
    label: "Processando recebimento",
    description:
      "Registrando a operação no Finity Mobile.",
    progress: 25,
  },

  [SYNC_STATES.TRANSMITTING]: {
    label: "Transmitindo informações",
    description:
      "Enviando os dados ao núcleo de sincronização.",
    progress: 50,
  },

  [SYNC_STATES.SYNCING]: {
    label: "Sincronizando dispositivos",
    description:
      "Atualizando as informações no Finity Web.",
    progress: 75,
  },

  [SYNC_STATES.SUCCESS]: {
    label: "Sincronização concluída",
    description:
      "As informações dos dois dispositivos estão atualizadas.",
    progress: 100,
  },
});

// ============================================
// FORMATAÇÃO MONETÁRIA
// ============================================

const currencyFormatter = new Intl.NumberFormat(
  "pt-BR",
  {
    style: "currency",
    currency: "BRL",
  }
);

export function formatSyncCurrency(valueInCents) {
  return currencyFormatter.format(
    valueInCents / 100
  );
}

// ============================================
// ESTADO FINANCEIRO DOS DISPOSITIVOS
// ============================================

function createDeviceData(isUpdated) {
  const receivedAmount = isUpdated
    ? SYNC_DEMO_DATA.receiptAmount
    : 0;

  const balance =
    SYNC_DEMO_DATA.initialBalance +
    receivedAmount;

  const pendingAmount =
    SYNC_DEMO_DATA.receiptAmount -
    receivedAmount;

  return {
    balance,
    receivedAmount,
    pendingAmount,

    isUpdated,
    isReceived: pendingAmount === 0,

    formattedBalance:
      formatSyncCurrency(balance),

    formattedReceivedAmount:
      formatSyncCurrency(receivedAmount),

    formattedPendingAmount:
      formatSyncCurrency(pendingAmount),
  };
}

// ============================================
// HOOK PRINCIPAL
// ============================================

export default function useSyncSimulation() {
  const reducedMotion = useReducedMotion();

  const [state, setState] = useState(
    SYNC_STATES.IDLE
  );

  // Armazena todos os temporizadores ativos.

  const timersRef = useRef([]);

  // Impede múltiplas execuções simultâneas,
  // inclusive antes da próxima renderização.

  const executionLockRef = useRef(false);

  // ==========================================
  // LIMPEZA DOS TEMPORIZADORES
  // ==========================================

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((timer) => {
      clearTimeout(timer);
    });

    timersRef.current = [];
  }, []);

  // ==========================================
  // AGENDAMENTO DAS ETAPAS
  // ==========================================

  const scheduleState = useCallback(
    (nextState, delay) => {
      const timer = setTimeout(() => {
        setState(nextState);

        timersRef.current =
          timersRef.current.filter(
            (activeTimer) =>
              activeTimer !== timer
          );
      }, delay);

      timersRef.current.push(timer);
    },
    []
  );

  // ==========================================
  // INICIAR SIMULAÇÃO
  // ==========================================

  const startSimulation = useCallback(() => {
    if (
      executionLockRef.current ||
      state !== SYNC_STATES.IDLE
    ) {
      return;
    }

    executionLockRef.current = true;

    clearTimers();

    // Para usuários que preferem movimento
    // reduzido, apresenta diretamente o resultado.

    if (reducedMotion) {
      setState(SYNC_STATES.SUCCESS);
      return;
    }

    setState(SYNC_STATES.PROCESSING);

    let elapsedTime = 0;

    SYNC_STEPS.forEach((step, index) => {
      elapsedTime += step.duration;

      const nextStep = SYNC_STEPS[index + 1];

      const nextState = nextStep
        ? nextStep.state
        : SYNC_STATES.SUCCESS;

      scheduleState(
        nextState,
        elapsedTime
      );
    });
  }, [
    state,
    reducedMotion,
    clearTimers,
    scheduleState,
  ]);

  // ==========================================
  // REINICIAR SIMULAÇÃO
  // ==========================================

  const resetSimulation = useCallback(() => {
    clearTimers();

    executionLockRef.current = false;

    setState(SYNC_STATES.IDLE);
  }, [clearTimers]);

  // ==========================================
  // LIMPEZA AO DESMONTAR
  // ==========================================

  useEffect(() => {
    return () => {
      clearTimers();

      executionLockRef.current = false;
    };
  }, [clearTimers]);

  // ==========================================
  // PREFERÊNCIA DE MOVIMENTO REDUZIDO
  // ==========================================

  useEffect(() => {
    const isRunning =
      state === SYNC_STATES.PROCESSING ||
      state === SYNC_STATES.TRANSMITTING ||
      state === SYNC_STATES.SYNCING;

    if (reducedMotion && isRunning) {
      clearTimers();

      setState(SYNC_STATES.SUCCESS);
    }
  }, [
    reducedMotion,
    state,
    clearTimers,
  ]);

  // ==========================================
  // ESTADOS DERIVADOS
  // ==========================================

  const isIdle =
    state === SYNC_STATES.IDLE;

  const isProcessing =
    state === SYNC_STATES.PROCESSING;

  const isTransmitting =
    state === SYNC_STATES.TRANSMITTING;

  const isSyncing =
    state === SYNC_STATES.SYNCING;

  const isSuccess =
    state === SYNC_STATES.SUCCESS;

  const isRunning =
    isProcessing ||
    isTransmitting ||
    isSyncing;

  // ==========================================
  // SINCRONIZAÇÃO DOS DISPOSITIVOS
  // ==========================================

  // O Mobile recebe a atualização primeiro.

  const isMobileUpdated =
    isTransmitting ||
    isSyncing ||
    isSuccess;

  // O Web recebe a atualização após a
  // conclusão da sincronização.

  const isWebUpdated = isSuccess;

  const mobile = createDeviceData(
    isMobileUpdated
  );

  const web = createDeviceData(
    isWebUpdated
  );

  // ==========================================
  // INFORMAÇÕES DA ETAPA ATUAL
  // ==========================================

  const currentInformation =
    STATE_INFORMATION[state];

  // ==========================================
  // INTERFACE PÚBLICA DO HOOK
  // ==========================================

  return {
    // Estado atual

    state,

    // Indicadores de estado

    isIdle,
    isProcessing,
    isTransmitting,
    isSyncing,
    isSuccess,
    isRunning,

    // Permissões de interação

    canStart: isIdle,
    canReset: !isIdle,

    // Informações da sincronização

    progress: currentInformation.progress,
    statusLabel: currentInformation.label,
    statusDescription:
      currentInformation.description,

    // Dados dos dispositivos

    mobile,
    web,

    // Dados ilustrativos

    receiptAmount:
      SYNC_DEMO_DATA.receiptAmount,

    formattedReceiptAmount:
      formatSyncCurrency(
        SYNC_DEMO_DATA.receiptAmount
      ),

    receiptDescription:
      SYNC_DEMO_DATA.description,

    receiptCategory:
      SYNC_DEMO_DATA.category,

    // Acessibilidade

    reducedMotion: Boolean(reducedMotion),

    // Ações

    startSimulation,
    resetSimulation,
  };
}
