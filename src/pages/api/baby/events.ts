// pages/api/baby/events.ts
import { getPool, sql } from '@/lib/mssql';
import type { NextApiRequest, NextApiResponse } from 'next';

type PostBody = {
  babyId: number;                 // obrigatório
  eventType: 'mamou' | 'xixi' | 'coco' | string;
  quantityML?: number | null;     // opcional (útil quando "mamou")
  notes?: string | null;          // opcional
  createdAt?: string | null;      // ISO opcional; default = agora (UTC)
};

// Util: validação leve (sem depender de libs)
function validate(body: any): { ok: boolean; err?: string } {
  if (typeof body?.babyId !== 'number' || body.babyId <= 0) {
    return { ok: false, err: 'babyId inválido (número > 0 é obrigatório).' };
  }
  if (typeof body?.eventType !== 'string' || body.eventType.trim().length === 0) {
    return { ok: false, err: 'eventType inválido (string não vazia é obrigatória).' };
  }
  if (body.quantityML != null && (typeof body.quantityML !== 'number' || body.quantityML < 0)) {
    return { ok: false, err: 'quantityML inválido (número >= 0).' };
  }
  if (body.createdAt != null && isNaN(Date.parse(body.createdAt))) {
    return { ok: false, err: 'createdAt inválido (use ISO, ex: 2025-09-09T12:34:56Z).' };
  }
  return { ok: true };
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const pool = await getPool();

    if (req.method === 'POST') {
      const body = req.body as PostBody;
      const v = validate(body);
      if (!v.ok) return res.status(400).json({ error: v.err });

      const nowIso = new Date().toISOString();
      const createdAt = body.createdAt ?? nowIso;

      const result = await pool
        .request()
        .input('BabyId', sql.Int, body.babyId)
        .input('EventType', sql.VarChar(20), body.eventType)
        .input('QuantityML', sql.Int, body.quantityML ?? null)
        .input('Notes', sql.NVarChar(500), body.notes ?? null)
        .input('CreatedAt', sql.DateTime2, new Date(createdAt))
        .query(`
          INSERT INTO BabyEvent (BabyId, EventType, QuantityML, Notes, CreatedAt)
          OUTPUT INSERTED.*
          VALUES (@BabyId, @EventType, @QuantityML, @Notes, @CreatedAt)
        `);

      return res.status(201).json({ data: result.recordset[0] });
    }

    if (req.method === 'GET') {
      // Filtros opcionais: babyId, eventType, from, to, limit
      const { babyId, eventType, from, to, limit } = req.query;

      const request = pool.request();

      if (babyId) request.input('BabyId', sql.Int, Number(babyId));
      if (eventType) request.input('EventType', sql.VarChar(20), String(eventType));
      if (from) request.input('From', sql.DateTime2, new Date(String(from)));
      if (to) request.input('To', sql.DateTime2, new Date(String(to)));
      request.input('Limit', sql.Int, Math.min(Number(limit ?? 50), 200)); // cap em 200

      const where: string[] = [];
      if (babyId) where.push('BabyId = @BabyId');
      if (eventType) where.push('EventType = @EventType');
      if (from) where.push('CreatedAt >= @From');
      if (to) where.push('CreatedAt <= @To');

      const query = `
        SELECT TOP (@Limit) *
        FROM BabyEvent
        ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
        ORDER BY CreatedAt DESC, Id DESC
      `;

      const result = await request.query(query);
      return res.status(200).json({ data: result.recordset });
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err: any) {
    console.error(err);
    return res.status(500).json({ error: 'Erro interno', details: err?.message });
  }
}