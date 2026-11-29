export default function ApiFeedback({ loading, error, onRetry, empty = false, emptyText = "Nenhum registro encontrado." }) {
  if (loading) return <div className="api-feedback" role="status">Carregando dados da API…</div>;
  if (error) return <div className="api-feedback api-error" role="alert"><span>{error}</span><button type="button" onClick={onRetry}>Tentar novamente</button></div>;
  if (empty) return <div className="api-feedback">{emptyText}</div>;
  return null;
}
