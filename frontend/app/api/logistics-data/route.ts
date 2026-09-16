import { NextResponse } from "next/server";
import path from "path";
import fs from "fs";

export async function GET() {
  // 1. Try FastAPI AI service first
  try {
    const aiRes = await fetch("http://127.0.0.1:8000/logistics/real-data", {
      cache: "no-store",
    });
    if (aiRes.ok) {
      const data = await aiRes.json();
      return Response.json(data);
    }
  } catch {
    // continue to local fallback
  }

  // 2. Direct read from sqlite via Node if AI service is starting
  try {
    const dbPath = path.resolve(process.cwd(), "..", "backend", "kisanflow_local.sqlite");
    if (fs.existsSync(dbPath)) {
      const sqlite3 = require("sqlite3").verbose();
      const db = new sqlite3.Database(dbPath);

      const queryAsync = (sql: string) =>
        new Promise<any[]>((resolve, reject) => {
          db.all(sql, [], (err: any, rows: any[]) => {
            if (err) reject(err);
            else resolve(rows);
          });
        });

      const farmers = await queryAsync(`
        SELECT f.user_id, f.farm_name, f.village, f.district, f.state, f.latitude, f.longitude, f.reliability_score,
               i.id as inventory_id, p.name as product_name, i.available_quantity_kg, i.asking_price_per_kg
        FROM farmers f
        JOIN inventory i ON i.farmer_user_id = f.user_id
        JOIN products p ON i.product_id = p.id
        WHERE f.latitude IS NOT NULL
      `);

      const vehicles = await queryAsync(`SELECT * FROM vehicles WHERE active = 1`);
      const destinations = await queryAsync(`SELECT * FROM buyers WHERE latitude IS NOT NULL`);

      db.close();

      return Response.json({
        success: true,
        source: "kisanflow_local.sqlite (Next.js server-side)",
        total_farmers: farmers.length,
        total_vehicles: vehicles.length,
        total_destinations: destinations.length,
        raw_records: { farmers, vehicles, destinations },
      });
    }
  } catch (err: any) {
    return Response.json({ success: false, error: err.message }, { status: 500 });
  }

  return Response.json({ success: false, message: "Database not accessible" }, { status: 503 });
}
