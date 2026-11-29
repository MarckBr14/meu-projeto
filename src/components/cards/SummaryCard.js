import { Link } from "react-router-dom";
import {
  ArrowRight,
  CreditCard,
  TrendingDown,
  TrendingUp,
} from "lucide-react";

const cardConfig = {
  balance: {
    icon: CreditCard,
    link: "/movimentacoes",
    linkText: "Ver detalhes",
  },
  income: {
    icon: TrendingUp,
    link: "/movimentacoes?tipo=entrada",
    linkText: "Ver entrada",
  },
  expense: {
    icon: TrendingDown,
    link: "/movimentacoes?tipo=saida",
    linkText: "Ver saídas",
  },
};

export default function SummaryCard({ title, description, value, type }) {
  const config = cardConfig[type] ?? cardConfig.balance;
  const Icon = config.icon;

  return (
    <article className={`summary-card ${type}`}>
      <div className="summary-card-content">
        <div className="summary-card-heading">
          <div className="summary-card-icon">
            <Icon size={19} strokeWidth={2} />
          </div>

          <div>
            <h2>{title}</h2>
            <p>{description}</p>
          </div>
        </div>

        <strong className="summary-card-value">{value}</strong>
      </div>

      <Link className="summary-card-footer" to={config.link}>
        <span>{config.linkText}</span>
        <ArrowRight size={16} />
      </Link>
    </article>
  );
}