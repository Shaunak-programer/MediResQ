
const Database = require("better-sqlite3");
const path = require("path");

const db = new Database(path.join(__dirname, "medresq.db"));

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT,
    role TEXT NOT NULL CHECK (
      role IN ('caller', 'dispatcher', 'driver', 'hospital', 'admin')
    ),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS ambulances (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    vehicle_number TEXT NOT NULL UNIQUE,
    driver_name TEXT NOT NULL,
    ambulance_type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'available'
      CHECK (status IN ('available', 'on_mission', 'maintenance')),
    zone TEXT NOT NULL,
    latitude REAL,
    longitude REAL
  );

  CREATE TABLE IF NOT EXISTS hospitals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    address TEXT NOT NULL,
    zone TEXT NOT NULL,
    latitude REAL,
    longitude REAL
  );

  CREATE TABLE IF NOT EXISTS hospital_resources (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    hospital_id INTEGER NOT NULL UNIQUE,
    total_beds INTEGER DEFAULT 0,
    available_beds INTEGER DEFAULT 0,
    icu_beds INTEGER DEFAULT 0,
    available_icu_beds INTEGER DEFAULT 0,
    ventilators INTEGER DEFAULT 0,
    available_ventilators INTEGER DEFAULT 0,
    staff_available INTEGER DEFAULT 0,
    FOREIGN KEY (hospital_id) REFERENCES hospitals(id)
  );

  CREATE TABLE IF NOT EXISTS emergency_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    request_code TEXT NOT NULL UNIQUE,
    patient_name TEXT NOT NULL,
    emergency_type TEXT NOT NULL,
    priority TEXT NOT NULL
      CHECK (priority IN ('low', 'medium', 'high', 'critical')),
    location TEXT NOT NULL,
    latitude REAL,
    longitude REAL,
    status TEXT NOT NULL DEFAULT 'pending'
      CHECK (status IN ('pending', 'dispatched', 'completed', 'cancelled')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS missions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    request_id INTEGER NOT NULL,
    ambulance_id INTEGER NOT NULL,
    hospital_id INTEGER,
    dispatcher_id INTEGER,
    status TEXT NOT NULL DEFAULT 'assigned'
      CHECK (status IN ('assigned', 'en_route', 'arrived', 'completed')),
    assigned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME,
    FOREIGN KEY (request_id) REFERENCES emergency_requests(id),
    FOREIGN KEY (ambulance_id) REFERENCES ambulances(id),
    FOREIGN KEY (hospital_id) REFERENCES hospitals(id),
    FOREIGN KEY (dispatcher_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS patient_vitals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    mission_id INTEGER NOT NULL,
    heart_rate INTEGER,
    blood_pressure TEXT,
    oxygen_level REAL,
    temperature REAL,
    notes TEXT,
    recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (mission_id) REFERENCES missions(id)
  );
`);

const seed = db.transaction(() => {
  const ambulanceCount = db.prepare(
    "SELECT COUNT(*) AS count FROM ambulances"
  ).get().count;

  if (ambulanceCount === 0) {
    db.prepare(`
      INSERT INTO ambulances
        (vehicle_number, driver_name, ambulance_type, status, zone)
      VALUES
        (?, ?, ?, ?, ?)
    `).run("AMB-001", "Ravi Kumar", "Advanced Life Support", "available", "Central Zone");

    db.prepare(`
      INSERT INTO ambulances
        (vehicle_number, driver_name, ambulance_type, status, zone)
      VALUES
        (?, ?, ?, ?, ?)
    `).run("AMB-002", "Arjun R", "Basic Life Support", "on_mission", "North Zone");

    db.prepare(`
      INSERT INTO ambulances
        (vehicle_number, driver_name, ambulance_type, status, zone)
      VALUES
        (?, ?, ?, ?, ?)
    `).run("AMB-003", "Sanjay M", "Advanced Life Support", "available", "East Zone");

    db.prepare(`
      INSERT INTO ambulances
        (vehicle_number, driver_name, ambulance_type, status, zone)
      VALUES
        (?, ?, ?, ?, ?)
    `).run("AMB-004", "Kiran S", "Basic Life Support", "maintenance", "South Zone");
  }

  const hospitalCount = db.prepare(
    "SELECT COUNT(*) AS count FROM hospitals"
  ).get().count;

  if (hospitalCount === 0) {
    const insertHospital = db.prepare(`
      INSERT INTO hospitals (name, address, zone)
      VALUES (?, ?, ?)
    `);

    const insertResources = db.prepare(`
      INSERT INTO hospital_resources
        (hospital_id, total_beds, available_beds, icu_beds,
         available_icu_beds, ventilators, available_ventilators,
         staff_available)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const hospitals = [
      ["City General Hospital", "MG Road", "Central Zone", 24, 12, 5, 2, 8, 5, 20],
      ["Apollo Medical Centre", "Indiranagar", "North Zone", 12, 6, 2, 1, 4, 2, 12],
      ["LifeCare Hospital", "Whitefield", "East Zone", 20, 0, 4, 0, 6, 0, 10]
    ];

    for (const hospital of hospitals) {
      const result = insertHospital.run(
        hospital[0], hospital[1], hospital[2]
      );

      insertResources.run(
        result.lastInsertRowid,
        ...hospital.slice(3)
      );
    }
  }

  const requestCount = db.prepare(
    "SELECT COUNT(*) AS count FROM emergency_requests"
  ).get().count;

  if (requestCount === 0) {
    const insertRequest = db.prepare(`
      INSERT INTO emergency_requests
        (request_code, patient_name, emergency_type, priority, location, status)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    insertRequest.run(
      "ER-1024", "Patient A", "Cardiac Emergency",
      "critical", "MG Road", "dispatched"
    );

    insertRequest.run(
      "ER-1025", "Patient B", "Road Accident",
      "high", "Indiranagar", "pending"
    );

    insertRequest.run(
      "ER-1026", "Patient C", "Breathing Difficulty",
      "high", "Whitefield", "completed"
    );
  }
});

seed();

console.log("MedResQ database initialized successfully.");

module.exports = db;
