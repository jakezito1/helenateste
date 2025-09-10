"use client";

import { useEffect, useMemo, useState } from "react";

type ResumoItem = {
  id?: number;
  tipo: string;
  data: string; // ISO
  quantityML?: number | null;
  notes?: string | null;
};

export default function Home() {
  const [resumo, setResumo] = useState<ResumoItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  // Modal
  const [modalAberto, setModalAberto] = useState(false);
  const [tipo, setTipo] = useState<"xixi" | "coco" | "mamou">("xixi");
  const [quantityML, setQuantityML] = useState<number | "">("");
  const [notes, setNotes] = useState("");

  // opcional: se você usa multi-bebê
  const babyId = 1;

  async function registrar(tipoParam?: "xixi" | "coco" | "mamou") {
    try {
      setErro(null);
      setLoading(true);

      // Se veio do botão "abrir modal", já pré-seleciona o tipo:
      if (tipoParam) {
        setTipo(tipoParam);
        setQuantityML("");
        setNotes("");
        setModalAberto(true);
        setLoading(false);
        return;
      }

      // Envio do formulário do modal:
      const body: any = { tipo, babyId, notes: notes || undefined };
      if (tipo === "mamou" && quantityML !== "" && Number(quantityML) >= 0) {
        body.quantityML = Number(quantityML);
      }

      const res = await fetch("/api/baby/registros", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error || "Falha ao registrar");
      }

      // Atualiza lista
      await carregarResumo();
      // Fecha modal
      setModalAberto(false);
    } catch (e: any) {
      setErro(e?.message || "Erro inesperado");
    } finally {
      setLoading(false);
    }
  }

  async function carregarResumo() {
    try {
      setErro(null);
      const res = await fetch("/api/baby/registros");
      if (!res.ok) throw new Error("Não foi possível carregar os registros");
      const raw = await res.json();

      // Aceita tanto { data: [...] } quanto [...] direto:
      const arr = Array.isArray(raw) ? raw : raw?.data || [];

      // Normaliza campos do backend:
      const normalizado: ResumoItem[] = arr.map((r: any) => ({
        id: r.Id ?? r.id,
        tipo: r.EventType ?? r.tipo,
        data: r.CreatedAt ?? r.createdAt ?? r.data, // tenta vários campos
        quantityML: r.QuantityML ?? r.quantityML ?? null,
        notes: r.Notes ?? r.notes ?? null,
      }));

      setResumo(normalizado);
    } catch (e: any) {
      setErro(e?.message || "Erro ao carregar");
    }
  }

  useEffect(() => {
    carregarResumo();
  }, []);

  const ultimoTitulo = useMemo(() => "📊 Últimos registros:", []);

  return (
    <main className="flex flex-col items-center min-h-screen bg-gray-100 p-6">
      <h1 className="text-2xl font-bold mb-6">📋 Registro da Helena</h1>

      {/* Ações principais: abrem o modal já com o tipo selecionado */}
      <div className="grid grid-cols-1 gap-4 w-full max-w-xs">
        <button
          onClick={() => registrar("xixi")}
          className="p-4 bg-blue-500 text-white rounded-2xl shadow active:scale-[0.98]"
        >
          🚼 Xixi
        </button>
        <button
          onClick={() => registrar("coco")}
          className="p-4 bg-yellow-500 text-white rounded-2xl shadow active:scale-[0.98]"
        >
          💩 Cocô
        </button>
        <button
          onClick={() => registrar("mamou")}
          className="p-4 bg-green-500 text-white rounded-2xl shadow active:scale-[0.98]"
        >
          🍼 Mamou
        </button>
      </div>

      {/* Lista */}
      <h2 className="text-xl font-semibold mt-8">{ultimoTitulo}</h2>

      {erro && (
        <div className="mt-3 text-sm text-red-600 bg-red-50 px-3 py-2 rounded-md">
          {erro}
        </div>
      )}

      <ul className="mt-4 space-y-2 w-full max-w-md">
        {resumo.length === 0 && (
          <li className="text-gray-500">Sem registros ainda.</li>
        )}
        {resumo.map((item, i) => (
          <li key={item.id ?? i} className="bg-white shadow p-3 rounded-lg">
            <div className="flex items-center justify-between">
              <span className="font-medium capitalize">{item.tipo}</span>
              <span className="text-sm text-gray-600">
                {item.data
                  ? new Date(item.data).toLocaleString("pt-BR")
                  : "--/--"}
              </span>
            </div>
            {item.tipo === "mamou" && item.quantityML != null && (
              <div className="text-sm text-gray-700 mt-1">
                Quantidade: {item.quantityML} ml
              </div>
            )}
            {item.notes && (
              <div className="text-sm text-gray-700 mt-1">Obs: {item.notes}</div>
            )}
          </li>
        ))}
      </ul>

      {/* Modal */}
      {modalAberto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Novo registro</h3>
              <button
                onClick={() => setModalAberto(false)}
                className="text-gray-500 hover:text-gray-700"
                aria-label="Fechar"
              >
                ✕
              </button>
            </div>

            {/* Tipo */}
            <label className="block mt-4 text-sm font-medium text-gray-700">
              Tipo
            </label>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(["xixi", "coco", "mamou"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTipo(t)}
                  className={`py-2 rounded-lg border ${
                    tipo === t
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-white text-gray-800 border-gray-300"
                  }`}
                >
                  {t === "xixi" ? "🚼 Xixi" : t === "coco" ? "💩 Cocô" : "🍼 Mamou"}
                </button>
              ))}
            </div>

            {/* Quantidade (só para mamou) */}
            {tipo === "mamou" && (
              <>
                <label className="block mt-4 text-sm font-medium text-gray-700">
                  Quantidade (ml)
                </label>
                <input
                  type="number"
                  min={0}
                  value={quantityML}
                  onChange={(e) =>
                    setQuantityML(e.target.value === "" ? "" : Number(e.target.value))
                  }
                  className="mt-2 w-full rounded-lg border border-gray-300 p-2 outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Ex.: 120"
                />
              </>
            )}

            {/* Observações */}
            <label className="block mt-4 text-sm font-medium text-gray-700">
              Observações
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-2 w-full rounded-lg border border-gray-300 p-2 min-h-[84px] outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Opcional"
            />

            {/* Ações */}
            <div className="mt-5 flex gap-3 justify-end">
              <button
                onClick={() => setModalAberto(false)}
                className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700"
              >
                Cancelar
              </button>
              <button
                onClick={() => registrar()}
                disabled={loading}
                className="px-4 py-2 rounded-lg bg-blue-600 text-white shadow disabled:opacity-60"
              >
                {loading ? "Salvando..." : "Salvar registro"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}