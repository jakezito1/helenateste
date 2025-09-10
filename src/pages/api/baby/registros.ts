// pages/api/registros.ts
import type { NextApiRequest, NextApiResponse } from "next";
import { getPool, sql } from "@/lib/mssql";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const pool = await getPool();

    if (req.method === "POST") {
      const { tipo, quantityML, notes, babyId } = req.body || {};
      if (!tipo || typeof tipo !== "string") {
        return res.status(400).json({ error: "Campo 'tipo' é obrigatório." });
      }
      const _babyId = Number(babyId ?? 1);

      const result = await pool
        .request()
        .input("BabyId", sql.Int, _babyId)
        .input("EventType", sql.VarChar(20), tipo)
        .input("QuantityML", sql.Int, quantityML ?? null)
        .input("Notes", sql.NVarChar(500), notes ?? null)
        .query(`
          INSERT INTO BabyEvent (BabyId, EventType, QuantityML, Notes, CreatedAt)
          OUTPUT INSERTED.*
          VALUES (@BabyId, @EventType, @QuantityML, @Notes, SYSUTCDATETIME())
        `);

      const r = result.recordset[0];
      return res.status(201).json({
        id: r.Id,
        tipo: r.EventType,
        data: r.CreatedAt,
        quantityML: r.QuantityML,
        notes: r.Notes,
      });
    }

    if (req.method === "GET") {
      const { limit = 20, babyId } = req.query;
      const request = pool.request();
      request.input("Limit", sql.Int, Math.min(Number(limit), 200));
      const where: string[] = [];
      if (babyId) {
        request.input("BabyId", sql.Int, Number(babyId));
        where.push("BabyId = @BabyId");
      }

      const query = `
        SELECT TOP (@Limit) Id, EventType, CreatedAt, QuantityML, Notes
        FROM BabyEvent
        ${where.length ? "WHERE " + where.join(" AND ") : ""}
        ORDER BY CreatedAt DESC, Id DESC
      `;
      const result = await request.query(query);

      // já devolve no formato esperado pelo front
      const data = result.recordset.map((r) => ({
        id: r.Id,
        tipo: r.EventType,
        data: r.CreatedAt,
        quantityML: r.QuantityML,
        notes: r.Notes,
      }));
      return res.status(200).json(data);
    }

    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Method not allowed" });
  } catch (err: any) {
    console.error(err);
    return res.status(500).json({ error: "Erro interno", details: err?.message });
  }
}