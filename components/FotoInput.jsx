"use client";
import { useRef, useState } from "react";
import { Camera, LoaderCircle, Video } from "lucide-react";
import { lerMidia, reduzirFoto } from "@/lib/imagem";

// Botão grande para tirar/escolher mídia; devolve uma data URL e seu tipo.
export default function FotoInput({ aoEscolher, texto = "Tirar ou escolher foto ou vídeo", ocupadoTexto = "Preparando a mídia…", className = "", somenteFoto = false, larguraCompleta = false }) {
  const input = useRef(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  async function escolheu(e) {
    const arq = e.target.files?.[0];
    e.target.value = "";
    if (!arq) return;
    setErro(""); setOcupado(true);
    try {
      await aoEscolher(somenteFoto ? await reduzirFoto(arq) : await lerMidia(arq));
    }
    catch (er) { setErro(er.message); }
    finally { setOcupado(false); }
  }

  return (
    <div className={className}>
      <input ref={input} type="file" accept={somenteFoto ? "image/*" : "image/*,video/mp4,video/webm,video/quicktime"} capture="environment" className="sr-only" onChange={escolheu} tabIndex={-1} />
      <button type="button" className={`${larguraCompleta ? "botao-acao" : "botao w-full sm:w-auto sm:max-w-full"} rounded-[20px] px-4 text-center text-base whitespace-nowrap sm:px-6 sm:text-lg`} onClick={() => input.current.click()} disabled={ocupado} aria-busy={ocupado}>
        {ocupado ? <LoaderCircle className="shrink-0 animate-spin" size={24} aria-hidden="true" /> : <><Camera className="shrink-0" size={26} /><Video className="shrink-0" size={22} /></>} {ocupado ? ocupadoTexto : texto}
      </button>
      {ocupado && <p role="status" aria-live="polite" className="sr-only">{ocupadoTexto}</p>}
      {erro && <p role="alert" className="mt-2 font-bold text-brasa">{erro}</p>}
    </div>
  );
}
