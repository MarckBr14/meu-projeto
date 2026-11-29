import SummaryCard from "../components/cards/SummaryCard";
import ExpenseCategoryChart from "../components/charts/ExpenseCategoryChart";
import MonthlyChart from "../components/charts/MonthlyChart";
import TransactionsList from "../components/TransactionsList";
import ApiFeedback from "../components/api/ApiFeedback";
import useApiResource from "../hooks/useApiResource";
import { finityApi } from "../services/finityApi";
import { formatCurrency } from "../utils/finance";
import "../styles/dashboard.css";

export default function DashboardPage() {
  const { data, loading, error, reload } = useApiResource(finityApi.dashboard);

  return (
    <section className="dashboard-content">
      <div className="page-heading">
        <h1>Visão Geral</h1>
        <p>Aqui está o resumo dos dados gerais.</p>
      </div>

      <ApiFeedback loading={loading} error={error} onRetry={reload} />

      <div className="summary-grid">
        <SummaryCard
          title="Nosso saldo"
          description="Disponível para você"
          value={data ? formatCurrency(data.saldo) : "—"}
          type="balance"
        />

        <SummaryCard
          title="Entradas"
          description="Total recebido este mês"
          value={data ? formatCurrency(data.totalReceitas) : "—"}
          type="income"
        />

        <SummaryCard
          title="Saídas"
          description="Total gasto este mês"
          value={data ? formatCurrency(data.totalDespesas) : "—"}
          type="expense"
        />
      </div>

      <div className="dashboard-sections">
        <ExpenseCategoryChart />
        <MonthlyChart />
        <TransactionsList />
      </div>
    </section>
  );
}
