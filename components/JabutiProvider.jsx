"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { api, token } from "@/lib/api";

const Ctx = createContext(null);
const CHAVE = "jabutiAtual";

export default function JabutiProvider({ children }) {
  const [jabutis, setJabutis] = useState([]);
  const [atual, setAtual] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [recarregando, setRecarregando] = useState(false);
  const [selecionandoId, setSelecionandoId] = useState(null);
  const [erro, setErro] = useState("");
  const pedidosAtivos = useRef(0);

  const carregarFotos = useCallback(async (id) => {
    setAtual((a) => (a?.id === id ? { ...a, fotosCarregando: true, erroFotos: "" } : a));
    try {
      const fotos = await api.fotos(id);
      setAtual((a) => (a?.id === id ? { ...a, fotos, fotosCarregando: false, erroFotos: "" } : a));
    } catch (e) {
      setAtual((a) => (a?.id === id ? { ...a, fotosCarregando: false, erroFotos: e.message } : a));
    }
  }, []);

  // Abre a tela com os dados do jabuti sem esperar a galeria; mídias chegam em seguida.
  const abrir = useCallback(async (id) => {
    const j = await api.ver(id);
    setAtual((anterior) => ({
      ...j,
      fotos: anterior?.id === id ? anterior.fotos : undefined,
      fotosCarregando: true,
      erroFotos: "",
    }));
    try { localStorage.setItem(CHAVE, String(id)); } catch {}
    void carregarFotos(id);
    return j;
  }, [carregarFotos]);

  const recarregar = useCallback(async (preferido) => {
    pedidosAtivos.current += 1;
    setRecarregando(true);
    setErro("");
    try {
      const lista = await api.listar();
      setJabutis(lista);
      let salvo = null;
      try { salvo = Number(localStorage.getItem(CHAVE)); } catch {}
      const alvo = lista.find((j) => j.id === (preferido ?? salvo)) || lista[0];
      if (alvo) await abrir(alvo.id);
      else setAtual(null);
    } catch (e) {
      setErro(e.message);
    } finally {
      pedidosAtivos.current = Math.max(0, pedidosAtivos.current - 1);
      setRecarregando(pedidosAtivos.current > 0);
      setCarregando(false);
    }
  }, [abrir]);
  useEffect(() => { recarregar(); }, [recarregar]);

  const [editora, setEditora] = useState(null);
  const [senhaCriada, setSenhaCriada] = useState(true);
  const [verificandoSessao, setVerificandoSessao] = useState(true);
  const [erroSessao, setErroSessao] = useState("");
  const verificarSessao = useCallback(async () => {
    setVerificandoSessao(true);
    setErroSessao("");
    try {
      const s = await api.sessao();
      setEditora(s.editora);
      setSenhaCriada(s.senha_criada);
      if (!s.editora) token.apagar();
    } catch (e) {
      setEditora(false);
      setErroSessao(e.message);
    } finally {
      setVerificandoSessao(false);
    }
  }, []);
  useEffect(() => { verificarSessao(); }, [verificarSessao]);

  const comToken = (pedido) => async (senha) => {
    const { token: t } = await pedido(senha);
    token.guardar(t);
    setErroSessao("");
    setEditora(true);
    setSenhaCriada(true);
  };
  const entrar = comToken(api.login);
  const criarSenha = comToken(api.criarSenha);
  const trocarSenha = comToken(api.trocarSenha);
  const sair = () => { token.apagar(); setEditora(false); };
  const comSessao = (fn) => async (...a) => {
    try { return await fn(...a); } catch (e) { if (!token.ler()) setEditora(false); throw e; }
  };

  const selecionar = async (id) => {
    if (selecionandoId !== null) return;
    setSelecionandoId(id);
    setErro("");
    try { return await abrir(id); }
    catch (e) { setErro(e.message); }
    finally { setSelecionandoId(null); }
  };

  const valor = {
    jabutis, atual, carregando, recarregando, selecionandoId, erro, recarregar,
    editora, senhaCriada, verificandoSessao, erroSessao, verificarSessao,
    entrar, criarSenha, sair, trocarSenha: comSessao(trocarSenha), selecionar,
    recarregarFotos: () => atual && carregarFotos(atual.id),
    atualizar: comSessao(async (dados) => {
      const j = await api.editar(atual.id, dados);
      setAtual((a) => ({ ...j, fotos: a?.fotos }));
      await recarregar(j.id);
      return j;
    }),
    registrar: comSessao(async (dados) => { const r = await api.registrar(atual.id, dados); await recarregar(atual.id); return r; }),
    registrarComProgresso: comSessao(async (dados, opcoes) => { const r = await api.registrarComProgresso(atual.id, dados, opcoes); await recarregar(atual.id); return r; }),
    apagarRegistro: comSessao(async (rid) => { await api.apagarRegistro(rid); await recarregar(atual.id); }),
    adicionarFoto: comSessao(async (dados) => { const r = await api.adicionarFoto(atual.id, dados); await recarregar(atual.id); return r; }),
    adicionarFotoComProgresso: comSessao(async (dados, opcoes) => { const r = await api.adicionarFotoComProgresso(atual.id, dados, opcoes); await recarregar(atual.id); return r; }),
    editarFoto: comSessao(async (fid, dados) => { const r = await api.editarFoto(fid, dados); await recarregar(atual.id); return r; }),
    apagarFoto: comSessao(async (fid) => { await api.apagarFoto(fid); await recarregar(atual.id); }),
    criar: comSessao((dados) => api.criar(dados)),
    apagar: comSessao(async (id) => { await api.apagar(id); await recarregar(); }),
  };
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}
export const useJabuti = () => useContext(Ctx);
