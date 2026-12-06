"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarDays, Edit3, Expand, Images, Trash2, Upload, X } from "lucide-react";
import { useJabuti } from "@/components/JabutiProvider";
import PrecisaJabuti from "@/components/PrecisaJabuti";
import SoEditora from "@/components/SoEditora";
import FotoInput from "@/components/FotoInput";
import { useConfirmacao, useAviso } from "@/components/Confirmacao";
import { dataBR, hoje } from "@/lib/datas";
import Midia from "@/components/Midia";
import LoadingStatus from "@/components/LoadingStatus";

function Galeria() {
  const { atual, erro: erroProvider, editora, adicionarFotoComProgresso, editarFoto, apagarFoto, recarregarFotos } = useJabuti();
  const confirmar = useConfirmacao();
  const avisar = useAviso();
  const [midia, setMidia] = useState(null);
  const [legenda, setLegenda] = useState("");
  const [data, setData] = useState(hoje());
  const [enviando, setEnviando] = useState(false);
  const [progresso, setProgresso] = useState(0);
  const [cancelando, setCancelando] = useState(false);
  const [ampliada, setAmpliada] = useState(null);
  const cancelamento = useRef(null);
  const [editando, setEditando] = useState(null);
  const [legendaEditada, setLegendaEditada] = useState("");
  const [salvandoLegenda, setSalvandoLegenda] = useState(false);
  const [apagandoId, setApagandoId] = useState(null);
  const carregandoGaleria = atual.fotosCarregando ?? atual.fotos === undefined;
  const fotos = atual.fotos || [];

  useEffect(() => {
    if (erroProvider) avisar({ titulo: "Não consegui carregar a galeria", texto: erroProvider });
  }, [erroProvider, avisar]);

  useEffect(() => {
    if (!ampliada) return;
    const fecharComEsc = (e) => { if (e.key === "Escape") setAmpliada(null); };
    document.addEventListener("keydown", fecharComEsc);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", fecharComEsc);
      document.body.style.overflow = overflow;
    };
  }, [ampliada]);

  async function enviar(e) {
    e.preventDefault();
    if (!midia || enviando) return;
    setEnviando(true);
    setProgresso(0);
    setCancelando(false);
    cancelamento.current = new AbortController();
    try {
      await adicionarFotoComProgresso(
        { foto: midia.src, tipo: midia.tipo, legenda: legenda.trim() || undefined, data: data || undefined },
        { signal: cancelamento.current.signal, onProgress: setProgresso },
      );
      setMidia(null);
      setLegenda("");
      setData(hoje());
      await avisar({ titulo: "Lembrança guardada!", texto: "A mídia já está na galeria.", perigo: false });
    } catch (er) {
      if (er.message !== "Upload cancelado.") avisar({ titulo: "Não consegui guardar a mídia", texto: er.message });
    } finally {
      cancelamento.current = null;
      setEnviando(false);
      setCancelando(false);
    }
  }

  function cancelarUpload() {
    if (!cancelamento.current) return;
    setCancelando(true);
    cancelamento.current.abort();
  }

  async function apagar(f) {
    if (apagandoId) return;
    if (!await confirmar({ titulo: "Apagar esta foto?", texto: "Essa lembrança vai sair da galeria.", textoConfirmar: "Apagar", textoCancelar: "Manter" })) return;
    setApagandoId(f.id);
    try {
      await apagarFoto(f.id);
      await avisar({ titulo: "Foto apagada", texto: "A lembrança foi removida da galeria.", perigo: false });
    } catch (er) {
      avisar({ titulo: "Não consegui apagar", texto: er.message });
    } finally {
      setApagandoId(null);
    }
  }

  function iniciarEdicao(f) {
    setEditando(f);
    setLegendaEditada(f.legenda || "");
  }

  function cancelarEdicao() {
    if (salvandoLegenda) return;
    setEditando(null);
    setLegendaEditada("");
  }

  async function salvarLegenda(e) {
    e.preventDefault();
    if (!editando) return;
    setSalvandoLegenda(true);
    try {
      await editarFoto(editando.id, { legenda: legendaEditada.trim() });
      setEditando(null);
      setLegendaEditada("");
      await avisar({ titulo: "Legenda atualizada", texto: "A descrição da lembrança foi salva.", perigo: false });
    } catch (er) {
      await avisar({ titulo: "Não consegui salvar a legenda", texto: er.message });
    } finally {
      setSalvandoLegenda(false);
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-5 py-8">
      <div className="flex items-center gap-4">
        <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-terra text-white"><Images size={36} /></div>
        <div>
          <h1 className="titulo-pagina">Galeria de {atual.nome}</h1>
          <p className="text-xl text-tinta/70">Momentos para guardar e rever.</p>
        </div>
      </div>

      <SoEditora aviso={`Só a tutora adiciona mídias de ${atual.nome}.`}>
        <form onSubmit={enviar} aria-busy={enviando} className="mt-8 rounded-blob bg-cartao p-5">
          <h2 className="text-2xl font-extrabold">Guardar uma lembrança</h2>
          {midia ? (
            <div className="mt-4 flex flex-wrap items-start gap-4">
              <Midia src={midia.src} tipo={midia.tipo} alt="Prévia da nova mídia" className="h-40 w-40 rounded-2xl border-4 border-casco object-cover" />
              <div className="min-w-[220px] flex-1">
                <label className="rotulo">Legenda <span className="font-semibold text-tinta/55">(opcional)</span>
                  <input className="campo mt-2" value={legenda} onChange={(e) => setLegenda(e.target.value)} maxLength={160} placeholder="Primeiro banho de sol" />
                </label>
                <label className="rotulo mt-4 flex items-center gap-2"><CalendarDays size={22} /> Data
                  <input className="campo ml-auto max-w-[190px] text-base" type="date" value={data} max={hoje()} onChange={(e) => setData(e.target.value)} />
                </label>
                {enviando && (
                  <div className="mt-4" role="status" aria-live="polite">
                    <div className="mb-1 flex justify-between text-sm font-bold">
                      <span>{cancelando ? "Cancelando…" : progresso >= 100 ? "Salvando no servidor…" : "Enviando mídia…"}</span>
                      <span>{progresso}% enviado · {100 - progresso}% restante</span>
                    </div>
                    <div className="h-3 overflow-hidden rounded-full bg-tinta/15" role="progressbar" aria-valuenow={progresso} aria-valuemin="0" aria-valuemax="100">
                      <div className="h-full rounded-full bg-folha transition-[width]" style={{ width: `${progresso}%` }} />
                    </div>
                    <button type="button" onClick={cancelarUpload} disabled={cancelando} className="botao-sec mt-3 w-full px-3 py-2 text-base">{cancelando ? "Cancelando…" : "Cancelar envio"}</button>
                  </div>
                )}
                {!enviando && <button className="botao mt-4 w-full"><Upload size={23} /> Guardar na galeria</button>}
              </div>
            </div>
          ) : <FotoInput className="mt-4" aoEscolher={setMidia} />}
        </form>
      </SoEditora>

      {atual.erroFotos ? (
        <section className="mt-10 rounded-blob bg-cartao p-8 text-center" role="alert">
          <p className="text-xl font-bold">Não consegui carregar as lembranças agora.</p>
          <button type="button" className="botao mt-4" onClick={recarregarFotos} disabled={carregandoGaleria} aria-busy={carregandoGaleria}>
            Tentar de novo
          </button>
        </section>
      ) : carregandoGaleria ? (
        <LoadingStatus mensagem="Buscando as lembranças…" className="mt-10 rounded-blob bg-cartao" />
      ) : fotos.length === 0 ? (
        <section className="mt-10 rounded-blob border-4 border-dashed border-terra/35 p-8 text-center">
          <Images className="mx-auto text-terra" size={54} />
          <h2 className="mt-3 text-2xl font-extrabold">A galeria ainda está vazia</h2>
          <p className="mt-1 text-lg">As mídias do dia também aparecem aqui.</p>
        </section>
      ) : (
        <section className="mt-10">
          <h2 className="text-3xl font-extrabold">{fotos.length} {fotos.length === 1 ? "lembrança" : "lembranças"}</h2>
          <div className="mt-4 grid auto-rows-fr grid-cols-2 items-stretch gap-4 sm:grid-cols-3">
            {fotos.map((f) => (
              <article key={f.id} className="flex h-full flex-col overflow-hidden rounded-blob bg-cartao shadow-sm">
                <div className="relative aspect-square shrink-0">
                  <Midia src={f.foto || f.media} tipo={f.tipo} alt={f.legenda || `Mídia de ${atual.nome}`} className="h-full w-full object-cover" />
                  <button type="button" onClick={() => setAmpliada(f)} aria-label={`Ampliar ${f.legenda || "mídia"}`} className="absolute right-2 top-2 grid h-10 w-10 place-items-center rounded-full bg-tinta/70 text-white shadow-lg backdrop-blur-sm"><Expand size={20} /></button>
                </div>
                <div className="flex min-h-[8.5rem] flex-1 flex-col p-3">
                  <div className="min-h-[3.5rem] overflow-hidden">
                    {f.legenda && <p className="text-lg font-bold leading-tight">{f.legenda}</p>}
                  </div>
                  {f.data && <p className="mt-1 text-sm font-semibold text-tinta/60">{dataBR(f.data, { day: "numeric", month: "long", year: "numeric" })}</p>}
                  <div className="mt-auto grid h-[3.5rem] min-w-0 grid-cols-2 items-end gap-1.5 border-t-2 border-tinta/10 pt-2 sm:gap-2">
                    {editora && (
                      <>
                      <button type="button" onClick={() => iniciarEdicao(f)} aria-label={`Editar ${f.legenda || "legenda"}`} className="flex min-w-0 min-h-11 items-center justify-center gap-1 rounded-xl border-2 border-folha/35 bg-fundo px-1 py-1.5 text-xs font-extrabold leading-none text-tinta shadow-[0_2px_0_rgb(var(--sombra-neutra)/0.22)] transition-colors hover:border-folha hover:bg-folha/15 focus-visible:border-folha disabled:opacity-50 sm:gap-1.5 sm:px-2 sm:text-sm"><Edit3 className="shrink-0" size={16} /> <span className="truncate">Editar</span></button>
                      <button type="button" onClick={() => apagar(f)} disabled={apagandoId === f.id} aria-busy={apagandoId === f.id} aria-label={`Apagar ${f.legenda || "lembrança"}`} className="flex min-w-0 min-h-11 items-center justify-center gap-1 rounded-xl border-2 border-brasa/35 bg-fundo px-1 py-1.5 text-xs font-extrabold leading-none text-brasa shadow-[0_2px_0_rgb(var(--sombra-neutra)/0.22)] transition-colors hover:border-brasa hover:bg-brasa/15 focus-visible:border-brasa disabled:cursor-wait disabled:opacity-60 sm:gap-1.5 sm:px-2 sm:text-sm"><Trash2 className="shrink-0" size={16} /> <span className="truncate">{apagandoId === f.id ? "Apagando…" : "Apagar"}</span></button>
                      </>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
      {editando && (
        <div role="dialog" aria-modal="true" aria-label="Editar legenda"
          className="fixed inset-0 z-50 grid place-items-center bg-tinta/50 p-5 backdrop-blur-sm dark:bg-black/60"
          onClick={(e) => { if (e.target === e.currentTarget) cancelarEdicao(); }}>
          <form onSubmit={salvarLegenda} aria-busy={salvandoLegenda} className="w-full max-w-md rounded-blob border-4 border-casco/40 bg-cartao p-6 text-tinta shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-2xl font-extrabold">Editar legenda</h2>
                <p className="mt-1 text-lg text-tinta/70">A mídia e a data permanecem iguais.</p>
              </div>
              <button type="button" onClick={cancelarEdicao} aria-label="Cancelar edição" className="rounded-full p-2 text-tinta/60 hover:bg-tinta/10"><X /></button>
            </div>
            <fieldset disabled={salvandoLegenda} className="min-w-0">
            <label className="rotulo mt-5">Descrição
              <textarea className="campo mt-2" rows={3} maxLength={200} value={legendaEditada} onChange={(e) => setLegendaEditada(e.target.value)} autoFocus placeholder="Escreva uma legenda para esta lembrança" />
            </label>
            {salvandoLegenda && <p role="status" aria-live="polite" className="mt-3 font-bold">Salvando a legenda…</p>}
            <div className="mt-5 flex gap-3">
              <button type="button" onClick={cancelarEdicao} className="botao-sec flex-1" disabled={salvandoLegenda}>Cancelar</button>
              <button type="submit" className="botao flex-1" disabled={salvandoLegenda}>{salvandoLegenda ? "Salvando…" : "Salvar"}</button>
            </div>
            </fieldset>
          </form>
        </div>
      )}
      {ampliada && (
        <div role="dialog" aria-modal="true" aria-label="Visualizar mídia ampliada"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setAmpliada(null); }}>
          <button type="button" autoFocus onClick={() => setAmpliada(null)} aria-label="Fechar visualização ampliada" className="absolute right-4 top-4 z-10 grid h-12 w-12 place-items-center rounded-full bg-white/15 text-white backdrop-blur-sm"><X size={28} /></button>
          <Midia src={ampliada.foto || ampliada.media} tipo={ampliada.tipo} alt={ampliada.legenda || `Mídia de ${atual.nome}`} className="max-h-[90vh] max-w-full rounded-2xl object-contain shadow-2xl" />
        </div>
      )}
    </main>
  );
}

export default function Pagina() {
  return <PrecisaJabuti><Galeria /></PrecisaJabuti>;
}
