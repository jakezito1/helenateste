// lib/mssql.ts
import sql from "mssql/msnodesqlv8";

const config: any = {
  server: "(localdb)\\MSSQLLocalDB",
  database: "BabyTracker",
  driver: "msnodesqlv8",
  options: {
    trustedConnection: true,
    trustServerCertificate: true, // LocalDB
  },
  pool: { max: 10, min: 0, idleTimeoutMillis: 30000 },
};

let pool: any = null;

export async function getPool() {
  if (pool && pool.connected) return pool;
  if (!pool) {
    pool = new sql.ConnectionPool(config);
  }
  if (!pool.connected) {
    await pool.connect();
  }
  return pool;
}

export { sql };