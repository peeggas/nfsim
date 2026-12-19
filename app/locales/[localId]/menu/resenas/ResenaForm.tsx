"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/cliente-api";

export function ResenaForm({ localId, platos }: { localId: string; platos: { id: string; nombre: string }[] }) {
  const router = useRouter();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comentario, setComentario] = useState("");
  const [platoId, setPlatoId] = useState("");
  const [estado, setEstado] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!rating) return setEstado({ tipo: "error", texto: "Elige de 1 a 5 estrellas." });
    setEnviando(true);
    try {
      await api(`/api/locales/${localId}/resenas`, "POST", { rating, comentario, plato_id: platoId || null });
      setRating(0); setComentario(""); setPlatoId("");
      setEstado({ tipo: "ok", texto: "Gracias. Tu reseña quedó publicada." });
      router.refresh();
    } catch (err) {
      setEstado({ tipo: "error", texto: (err as Error).message });
    } finally {
      setEnviando(false);
    }
  }

  const etiquetas = ["", "Mala", "Regular", "Buena", "Muy buena", "Excelente"];
  return (
    <form onSubmit={enviar} className="panel grid h-fit gap-4 lg:sticky lg:top-20">
      <h2 className="text-xl font-bold">Deja tu reseña</h2>
      <fieldset>
        <legend className="text-sm font-semibold">Valoración</legend>
        <div className="mt-1 flex items-center gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((k) => (
            <button
              type="button"
              key={k}
              onClick={() => setRating(k)}
              onMouseEnter={() => setHover(k)}
              aria-label={`${k} ${k === 1 ? "estrella" : "estrellas"}`}
              aria-pressed={rating === k}
              className={`text-4xl leading-none transition-colors ${(hover || rating) >= k ? "text-[#e3a008]" : "text-line"}`}
            >
              ★
            </button>
          ))}
          <span className="ml-2 text-sm font-semibold text-muted">{etiquetas[hover || rating]}</span>
        </div>
      </fieldset>
      <label className="grid gap-1 text-sm font-semibold">
        Plato (opcional)
        <select value={platoId} onChange={(e) => setPlatoId(e.target.value)} className="field">
          <option value="">El local en general</option>
          {platos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
        </select>
      </label>
      <label className="grid gap-1 text-sm font-semibold">
        Comentario
        <textarea value={comentario} onChange={(e) => setComentario(e.target.value)} rows={4} maxLength={600} className="field" placeholder="¿Qué te gustó? ¿Qué mejorarías?" />
      </label>
      <button disabled={enviando} className="btn btn-primary">{enviando ? "Enviando…" : "Publicar reseña"}</button>
      {estado ? <p role={estado.tipo === "error" ? "alert" : "status"} className={`text-sm font-semibold ${estado.tipo === "error" ? "text-alert" : "text-ready"}`}>{estado.texto}</p> : null}
    </form>
  );
}
