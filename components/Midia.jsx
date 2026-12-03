import { urlMidia } from "@/lib/midia";

function tipoDaMidia(midia, tipo) {
  if (tipo === "video" || tipo?.startsWith("video/") || midia?.startsWith("data:video/")) return "video";
  return "imagem";
}

export default function Midia({ src, tipo, alt, className = "", controls = true }) {
  if (!src) return null;
  const url = urlMidia(src);
  if (tipoDaMidia(src, tipo) === "video") {
    return <video src={url} className={className} controls={controls} preload="metadata" playsInline aria-label={alt} />;
  }
  return <img src={url} alt={alt} className={className} loading="lazy" decoding="async" />;
}
