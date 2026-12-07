
const db = require("./db");

console.log("\n--- AMBULANCES ---");
console.table(db.prepare("SELECT * FROM ambulances").all());

console.log("\n--- HOSPITALS ---");
console.table(
  db.prepare(`
    SELECT h.name, h.zone, r.available_beds, r.available_icu_beds
    FROM hospitals h
    JOIN hospital_resources r ON h.id = r.hospital_id
  `).all()
);

console.log("\n--- EMERGENCY REQUESTS ---");
console.table(db.prepare("SELECT * FROM emergency_requests").all());

db.close();
