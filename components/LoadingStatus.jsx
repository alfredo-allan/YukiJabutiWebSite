import { LoaderCircle } from "lucide-react";

export default function LoadingStatus({ mensagem = "Carregando…", className = "" }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={`mx-auto flex min-h-40 max-w-xl flex-col items-center justify-center gap-4 px-5 py-10 text-center text-lg font-bold text-tinta/75 ${className}`}
    >
      <LoaderCircle className="animate-spin text-brasa" size={38} aria-hidden="true" />
      <p>{mensagem}</p>
    </div>
  );
}
