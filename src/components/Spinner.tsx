interface SpinnerProps {
  texto?: string;
}

export default function Spinner({ texto = 'Carregando...' }: SpinnerProps) {
  return (
    <div className="d-flex justify-content-center align-items-center gap-2 text-muted py-5" role="status">
      <div className="spinner-border spinner-border-sm" aria-hidden="true" />
      <span>{texto}</span>
    </div>
  );
}
