import { CONFIG } from "./config";

// A API devolve o endereço da mídia (ex.: "/api/fotos/12/arquivo"), não o arquivo inteiro.
// Prévias locais (data: e blob:) e endereços completos passam direto.
export function urlMidia(src) {
  if (!src) return null;
  if (/^(data:|blob:|https?:)/.test(src)) return src;
  return `${CONFIG.api}${src.startsWith("/") ? "" : "/"}${src}`;
}
