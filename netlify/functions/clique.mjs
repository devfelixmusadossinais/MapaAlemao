// Conta, por dia (horário de Brasília), quantas pessoas clicaram em "Só quero os mapas".
// POST soma 1 e devolve a posição; GET só lê o total do dia.
import { getStore } from "@netlify/blobs";

export default async (req) => {
  const dia = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
  const store = getStore({ name: "cliques-compra", consistency: "strong" });
  const chave = "inicio-" + dia;
  let n = parseInt((await store.get(chave)) || "0", 10) || 0;
  if (req.method === "POST") {
    n += 1;
    await store.set(chave, String(n));
  }
  return Response.json({ dia, n }, { headers: { "cache-control": "no-store" } });
};

export const config = { path: "/api/clique" };
