import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import { seed } from "./seed";

const url = process.env.ADMIN_DATABASE_URL;
if (!url) throw new Error("ADMIN_DATABASE_URL이 필요합니다.");

const pool = new Pool({ connectionString: url });
await seed(drizzle(pool));
await pool.end();
console.log("샘플 데이터를 넣었습니다.");
