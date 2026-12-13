/**
 * Seed Neon with demo pins. Requires DATABASE_URL.
 * Usage: node scripts/seed.mjs
 */
import { neon } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is required");
  process.exit(1);
}

const sql = neon(url);
const now = Date.now();

const seeds = [
  {
    id: "seed-victoria-water",
    service: "water",
    lat: -4.6191,
    lng: 55.4513,
    type: "street",
    grade: 4,
    note: "Burst pipe near market — road wet",
    contact: null,
    createdAt: new Date(now - 1000 * 60 * 45).toISOString(),
  },
  {
    id: "seed-beau-vallon-water",
    service: "water",
    lat: -4.6145,
    lng: 55.4278,
    type: "street",
    grade: 3,
    note: "Leaking hydrant",
    contact: null,
    createdAt: new Date(now - 1000 * 60 * 120).toISOString(),
  },
  {
    id: "seed-anse-royale-water",
    service: "water",
    lat: -4.7382,
    lng: 55.5201,
    type: "residence",
    grade: 5,
    note: "No water since morning",
    contact: { name: "Sample Resident", phone: "2712345" },
    createdAt: new Date(now - 1000 * 60 * 30).toISOString(),
  },
  {
    id: "seed-roche-caiman-power",
    service: "electricity",
    lat: -4.635,
    lng: 55.47,
    type: "street",
    grade: 3,
    note: "Lights out along the main road",
    contact: null,
    createdAt: new Date(now - 1000 * 60 * 55).toISOString(),
  },
  {
    id: "seed-roche-caiman-power-2",
    service: "electricity",
    lat: -4.6362,
    lng: 55.4715,
    type: "street",
    grade: 4,
    note: "Whole block dark — transformer area",
    contact: null,
    createdAt: new Date(now - 1000 * 60 * 40).toISOString(),
  },
  {
    id: "seed-roche-caiman-power-3",
    service: "electricity",
    lat: -4.6338,
    lng: 55.4688,
    type: "residence",
    grade: 3,
    note: "No power since afternoon",
    contact: { name: "Sample Neighbour", phone: "2522222" },
    createdAt: new Date(now - 1000 * 60 * 35).toISOString(),
  },
  {
    id: "seed-providence-power",
    service: "electricity",
    lat: -4.65,
    lng: 55.48,
    type: "residence",
    grade: 2,
    note: "Flickering since last night",
    contact: { name: "Sample Account", phone: "2511111" },
    createdAt: new Date(now - 1000 * 60 * 80).toISOString(),
  },
  {
    id: "seed-victoria-traffic",
    service: "traffic",
    lat: -4.622,
    lng: 55.455,
    type: "street",
    grade: 4,
    note: "Lane blocked near clock tower",
    contact: null,
    createdAt: new Date(now - 1000 * 60 * 25).toISOString(),
  },
  {
    id: "seed-east-coast-pothole",
    service: "potholes",
    lat: -4.66,
    lng: 55.5,
    type: "street",
    grade: 3,
    note: "Deep hole after rain",
    contact: null,
    createdAt: new Date(now - 1000 * 60 * 200).toISOString(),
  },
];

for (const s of seeds) {
  const contactJson = s.contact ? JSON.stringify(s.contact) : null;
  await sql`
    INSERT INTO reports (
      id, service, lat, lng, type, grade, note, photo_url, contact, created_at, repost_of
    ) VALUES (
      ${s.id},
      ${s.service},
      ${s.lat},
      ${s.lng},
      ${s.type},
      ${s.grade},
      ${s.note},
      NULL,
      ${contactJson}::jsonb,
      ${s.createdAt}::timestamptz,
      NULL
    )
    ON CONFLICT (id) DO NOTHING
  `;
}

console.log(`Seeded ${seeds.length} demo reports`);
