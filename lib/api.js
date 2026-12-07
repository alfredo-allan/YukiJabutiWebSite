import { CONFIG } from "./config";

// Token da tutora (só ela altera; sem token o diário é só para ver)
const CHAVE_TOKEN = "tokenEditora";
export const token = {
  ler: () => { try { return localStorage.getItem(CHAVE_TOKEN); } catch { return null; } },
  guardar: (t) => { try { localStorage.setItem(CHAVE_TOKEN, t); } catch {} },
  apagar: () => { try { localStorage.removeItem(CHAVE_TOKEN); } catch {} },
};

function cabecalhoAutorizacao(valor = token.ler()) {
  return valor ? { Authorization: `Bearer ${valor}` } : {};
}

function mensagemErro(dados, status) {
  if (status === 401) {
    return `${dados.erro || "Sua sessão de tutora expirou."} Entre novamente para continuar.`;
  }
  return dados.erro || "O servidor respondeu com erro. Tente de novo.";
}

async function req(caminho, opcoes = {}) {
  const t = token.ler();
  let r;
  try {
    r = await fetch(`${CONFIG.api}/api${caminho}`, {
      ...opcoes,
      headers: { "Content-Type": "application/json", ...cabecalhoAutorizacao(t), ...opcoes.headers },
    });
  } catch {
    throw new Error("Não consegui falar com o servidor. Confira a internet e tente de novo.");
  }
  const dados = await r.json().catch(() => ({}));
  if (r.status === 401 && t && token.ler() === t && caminho !== "/login") token.apagar();
  if (!r.ok) throw new Error(mensagemErro(dados, r.status));
  return dados;
}
const corpo = (d) => JSON.stringify(d);

function reqComProgresso(caminho, dados, { onProgress, onUploadProgress, onUploadComplete, signal } = {}) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const requestBody = corpo(dados);
    const tamanhoCorpo = new Blob([requestBody]).size;
    let tokenUsado = null;
    let cancelado = false;
    const terminar = () => {
      if (signal) signal.removeEventListener("abort", abortar);
    };
    const abortar = () => {
      cancelado = true;
      xhr.abort();
    };
    xhr.open("POST", `${CONFIG.api}/api${caminho}`);
    xhr.setRequestHeader("Content-Type", "application/json");
    // Read immediately before send so a login completed during preparation is honored.
    tokenUsado = token.ler();
    const autorizacao = cabecalhoAutorizacao(tokenUsado).Authorization;
    if (autorizacao) xhr.setRequestHeader("Authorization", autorizacao);
    xhr.upload.onprogress = (evento) => {
      const total = evento.lengthComputable ? evento.total : tamanhoCorpo;
      onUploadProgress?.({
        loaded: evento.loaded,
        total,
        lengthComputable: evento.lengthComputable,
      });
      if (total > 0) onProgress?.(Math.min(100, Math.round((evento.loaded / total) * 100)));
    };
    xhr.upload.onload = () => onUploadComplete?.();
    xhr.onload = () => {
      terminar();
      let resposta = {};
      try { resposta = JSON.parse(xhr.responseText || "{}"); } catch {}
      if (xhr.status === 401 && tokenUsado && token.ler() === tokenUsado) token.apagar();
      if (xhr.status < 200 || xhr.status >= 300) {
        reject(new Error(mensagemErro(resposta, xhr.status)));
        return;
      }
      onProgress?.(100);
      resolve(resposta);
    };
    xhr.onerror = () => { terminar(); reject(new Error("Não consegui falar com o servidor. Confira a internet e tente de novo.")); };
    xhr.onabort = () => { terminar(); reject(new Error(cancelado ? "Upload cancelado." : "O upload foi interrompido.")); };
    if (signal) {
      if (signal.aborted) { abortar(); return; }
      signal.addEventListener("abort", abortar, { once: true });
    }
    xhr.send(requestBody);
  });
}

export const api = {
  login: (senha) => req("/login", { method: "POST", body: corpo({ senha }) }),
  sessao: () => req("/sessao"),
  criarSenha: (senha) => req("/senha", { method: "POST", body: corpo({ senha }) }),
  trocarSenha: (senha) => req("/senha", { method: "PUT", body: corpo({ senha }) }),
  listar: () => req("/jabutis"),
  ver: (id) => req(`/jabutis/${id}`),
  criar: (d) => req("/jabutis", { method: "POST", body: corpo(d) }),
  editar: (id, d) => req(`/jabutis/${id}`, { method: "PATCH", body: corpo(d) }),
  apagar: (id) => req(`/jabutis/${id}`, { method: "DELETE" }),
  registrar: (id, d) => req(`/jabutis/${id}/registros`, { method: "POST", body: corpo(d) }),
  registrarComProgresso: (id, d, opcoes) => reqComProgresso(`/jabutis/${id}/registros`, d, opcoes),
  apagarRegistro: (rid) => req(`/registros/${rid}`, { method: "DELETE" }),
  fotos: (id) => req(`/jabutis/${id}/fotos`),
  adicionarFoto: (id, d) => req(`/jabutis/${id}/fotos`, { method: "POST", body: corpo(d) }),
  adicionarFotoComProgresso: (id, d, opcoes) => reqComProgresso(`/jabutis/${id}/fotos`, d, opcoes),
  editarFoto: (id, d) => req(`/fotos/${id}`, { method: "PATCH", body: corpo(d) }),
  apagarFoto: (fid) => req(`/fotos/${fid}`, { method: "DELETE" }),
};
