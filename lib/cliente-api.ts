// Llamadas a la API desde componentes de cliente.
export async function api<T>(url: string, metodo: "POST" | "PATCH", body: unknown): Promise<T> {
  const r = await fetch(url, {
    method: metodo,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((json as { error?: string }).error ?? "No se pudo completar la acción.");
  return json as T;
}
