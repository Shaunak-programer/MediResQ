
const express = require("express");
const cors = require("cors");
const Database = require("better-sqlite3");
const path = require("path");

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

const db = new Database(
  path.join(__dirname, "database", "medresq.db")
);

db.pragma("foreign_keys = ON");
// Ambulance management database migrations
const ambulanceColumns = db.prepare(
  "PRAGMA table_info(ambulances)"
).all();

if (!ambulanceColumns.some(col => col.name === "is_active")) {
  db.exec(`
    ALTER TABLE ambulances
    ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1
  `);
}

if (!ambulanceColumns.some(col => col.name === "driver_phone")) {
  db.exec(`
    ALTER TABLE ambulances
    ADD COLUMN driver_phone TEXT
  `);
}

if (!ambulanceColumns.some(col => col.name === "maintenance_notes")) {
  db.exec(`
    ALTER TABLE ambulances
    ADD COLUMN maintenance_notes TEXT
  `);
}

// Add selected hospital reference to emergency requests if missing
const requestColumns = db.prepare(
  "PRAGMA table_info(emergency_requests)"
).all();

if (!requestColumns.some(col => col.name === "selected_hospital_id")) {
  db.exec(`
    ALTER TABLE emergency_requests
    ADD COLUMN selected_hospital_id INTEGER
    REFERENCES hospitals(id)
  `);
}

// Create ambulance dispatch assignments table
db.exec(`
  CREATE TABLE IF NOT EXISTS dispatch_assignments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    request_id INTEGER NOT NULL UNIQUE,
    ambulance_id INTEGER NOT NULL,
    assigned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (request_id) REFERENCES emergency_requests(id),
    FOREIGN KEY (ambulance_id) REFERENCES ambulances(id)
  )
`);

// Get hospitals with resources from the correct table
function getHospitals() {
  return db.prepare(`
    SELECT
      h.id,
      h.name,
      h.address,
      h.zone,
      h.latitude,
      h.longitude,
      COALESCE(r.total_beds, 0) AS total_beds,
      COALESCE(r.available_beds, 0) AS available_beds,
      COALESCE(r.icu_beds, 0) AS total_icu_beds,
      COALESCE(r.available_icu_beds, 0) AS available_icu_beds,
      COALESCE(r.ventilators, 0) AS ventilators,
      COALESCE(r.available_ventilators, 0) AS available_ventilators,
      COALESCE(r.staff_available, 0) AS staff_available
    FROM hospitals h
    LEFT JOIN hospital_resources r
      ON h.id = r.hospital_id
    ORDER BY h.id
  `).all();
}

// Health check
app.get("/", (req, res) => {
  res.json({ message: "MedResQ API is running!" });
});

// Get dashboard data
app.get("/api/dashboard", (req, res) => {
  try {
    const ambulances = db.prepare(
      "SELECT * FROM ambulances"
    ).all();

    const hospitals = getHospitals();

    const requests = db.prepare(`
      SELECT
        er.*,
        a.vehicle_number AS ambulance_number
      FROM emergency_requests er
      LEFT JOIN dispatch_assignments da
        ON er.id = da.request_id
      LEFT JOIN ambulances a
        ON da.ambulance_id = a.id
      ORDER BY er.id DESC
    `).all();

    res.json({
      ambulances,
      hospitals,
      requests,
      stats: {
        totalEmergencies: requests.length,
        availableAmbulances: ambulances.filter(
          a => a.status === "available"
        ).length,
        activeMissions: requests.filter(
          r => r.status === "dispatched"
        ).length,
        partnerHospitals: hospitals.length
      }
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all emergency requests
app.get("/api/requests", (req, res) => {
  try {
    const requests = db.prepare(
      "SELECT * FROM emergency_requests ORDER BY id DESC"
    ).all();

    res.json(requests);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create a new emergency request
app.post("/api/requests", (req, res) => {
  try {
    const {
      patient_name,
      emergency_type,
      priority,
      location
    } = req.body;

    if (!patient_name || !emergency_type || !priority || !location) {
      return res.status(400).json({
        error: "All fields are required"
      });
    }

    const requestCode = `ER-${Date.now()}`;

   const result = db.prepare(`
  INSERT INTO emergency_requests
  (request_code, patient_name, emergency_type, priority, location, status)
  VALUES (?, ?, ?, ?, ?, 'pending')
`).run(
  requestCode,
  patient_name,
  emergency_type,
  priority.toLowerCase(),
  location
);

    res.status(201).json({
      message: "Emergency request created successfully",
      id: result.lastInsertRowid,
      request_code: requestCode
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Dispatch an ambulance to an emergency request
app.post("/api/requests/:requestCode/dispatch", (req, res) => {
  try {
    const request = db.prepare(
      "SELECT * FROM emergency_requests WHERE request_code = ?"
    ).get(req.params.requestCode);

    if (!request) {
      return res.status(404).json({
        error: "Request not found"
      });
    }

    if (request.status !== "pending") {
      return res.status(409).json({
        error: "This request is not pending"
      });
    }

    const ambulance = db.prepare(`
      SELECT *
      FROM ambulances
      WHERE status = 'available'
AND is_active = 1
      ORDER BY (
        SELECT COUNT(*)
        FROM dispatch_assignments da
        WHERE da.ambulance_id = ambulances.id
      ) ASC, id ASC
      LIMIT 1
    `).get();

    if (!ambulance) {
      return res.status(409).json({
        error: "No available ambulance"
      });
    }

    const dispatch = db.transaction(() => {
      db.prepare(
        "UPDATE ambulances SET status = 'on_mission' WHERE id = ?"
      ).run(ambulance.id);

      db.prepare(
        "UPDATE emergency_requests SET status = 'dispatched' WHERE id = ?"
      ).run(request.id);

      db.prepare(`
        INSERT INTO dispatch_assignments (request_id, ambulance_id)
        VALUES (?, ?)
      `).run(request.id, ambulance.id);
    });

    dispatch();

    res.json({
      message: "Ambulance dispatched successfully",
      ambulance: ambulance.vehicle_number,
      request: request.request_code
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Complete an emergency mission
app.post("/api/requests/:requestCode/complete", (req, res) => {
  try {
    const request = db.prepare(
      "SELECT * FROM emergency_requests WHERE request_code = ?"
    ).get(req.params.requestCode);

    if (!request) {
      return res.status(404).json({
        error: "Request not found"
      });
    }

    if (request.status !== "dispatched") {
      return res.status(409).json({
        error: "This request is not currently dispatched"
      });
    }

    const assignment = db.prepare(
      "SELECT ambulance_id FROM dispatch_assignments WHERE request_id = ?"
    ).get(request.id);

    if (!assignment) {
      return res.status(404).json({
        error: "Ambulance assignment not found"
      });
    }

    const completeMission = db.transaction(() => {
      db.prepare(
        "UPDATE emergency_requests SET status = 'completed' WHERE id = ?"
      ).run(request.id);

      db.prepare(
        "UPDATE ambulances SET status = 'available' WHERE id = ?"
      ).run(assignment.ambulance_id);
    });

    completeMission();

    res.json({
      message: "Emergency mission completed successfully"
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// Get all ambulances
app.get("/api/ambulances", (req, res) => {
  try {
    res.json(
      db.prepare("SELECT * FROM ambulances ORDER BY id DESC").all()
    );
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add a new ambulance
app.post("/api/ambulances", (req, res) => {
  try {
    const {
      vehicle_number,
      driver_name,
      driver_phone,
      ambulance_type,
      zone
    } = req.body;

    if (!vehicle_number || !driver_name || !ambulance_type || !zone) {
      return res.status(400).json({
        error: "Vehicle number, driver name, ambulance type and zone are required"
      });
    }

    const result = db.prepare(`
      INSERT INTO ambulances
      (vehicle_number, driver_name, driver_phone, ambulance_type, status, zone, is_active)
      VALUES (?, ?, ?, ?, 'available', ?, 1)
    `).run(
      vehicle_number.trim(),
      driver_name.trim(),
      driver_phone || null,
      ambulance_type,
      zone.trim()
    );

    res.status(201).json({
      message: "Ambulance added successfully",
      id: result.lastInsertRowid
    });

  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return res.status(409).json({
        error: "This vehicle number already exists"
      });
    }

    res.status(500).json({ error: error.message });
  }
});

// Edit ambulance details
app.put("/api/ambulances/:id", (req, res) => {
  try {
    const ambulance = db.prepare(
      "SELECT * FROM ambulances WHERE id = ?"
    ).get(req.params.id);

    if (!ambulance) {
      return res.status(404).json({ error: "Ambulance not found" });
    }

    if (ambulance.status === "on_mission") {
      return res.status(409).json({
        error: "Cannot edit an ambulance during an active mission"
      });
    }

    const {
      vehicle_number,
      driver_name,
      driver_phone,
      ambulance_type,
      zone
    } = req.body;

    if (!vehicle_number || !driver_name || !ambulance_type || !zone) {
      return res.status(400).json({
        error: "Required ambulance details are missing"
      });
    }

    db.prepare(`
      UPDATE ambulances
      SET vehicle_number = ?,
          driver_name = ?,
          driver_phone = ?,
          ambulance_type = ?,
          zone = ?
      WHERE id = ?
    `).run(
      vehicle_number.trim(),
      driver_name.trim(),
      driver_phone || null,
      ambulance_type,
      zone.trim(),
      req.params.id
    );

    res.json({ message: "Ambulance details updated successfully" });

  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return res.status(409).json({
        error: "This vehicle number already exists"
      });
    }

    res.status(500).json({ error: error.message });
  }
});

// Change ambulance status
app.patch("/api/ambulances/:id/status", (req, res) => {
  try {
    const { status, maintenance_notes } = req.body;

    if (!["available", "maintenance"].includes(status)) {
      return res.status(400).json({
        error: "Status must be available or maintenance"
      });
    }

    const ambulance = db.prepare(
      "SELECT * FROM ambulances WHERE id = ?"
    ).get(req.params.id);

    if (!ambulance) {
      return res.status(404).json({ error: "Ambulance not found" });
    }

    if (ambulance.status === "on_mission") {
      return res.status(409).json({
        error: "Cannot change status during an active mission"
      });
    }

    db.prepare(`
      UPDATE ambulances
      SET status = ?, maintenance_notes = ?
      WHERE id = ?
    `).run(
      status,
      status === "maintenance" ? (maintenance_notes || null) : null,
      req.params.id
    );

    res.json({ message: "Ambulance status updated successfully" });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Deactivate or reactivate an ambulance
app.patch("/api/ambulances/:id/active", (req, res) => {
  try {
    const { is_active } = req.body;

    if (typeof is_active !== "boolean") {
      return res.status(400).json({
        error: "is_active must be true or false"
      });
    }

    const ambulance = db.prepare(
      "SELECT * FROM ambulances WHERE id = ?"
    ).get(req.params.id);

    if (!ambulance) {
      return res.status(404).json({ error: "Ambulance not found" });
    }

    if (ambulance.status === "on_mission") {
      return res.status(409).json({
        error: "Cannot deactivate or reactivate an ambulance during an active mission"
      });
    }

    db.prepare(
      "UPDATE ambulances SET is_active = ? WHERE id = ?"
    ).run(is_active ? 1 : 0, req.params.id);

    res.json({
      message: is_active
        ? "Ambulance reactivated successfully"
        : "Ambulance deactivated successfully"
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// Get all hospitals with their resources
app.get("/api/hospitals", (req, res) => {
  try {
    res.json(getHospitals());
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update hospital resources
app.put("/api/hospitals/:id/resources", (req, res) => {
  try {
    const hospitalId = Number(req.params.id);

    const {
      total_beds,
      available_beds,
      total_icu_beds,
      available_icu_beds
    } = req.body;

    const values = [
      total_beds,
      available_beds,
      total_icu_beds,
      available_icu_beds
    ];

    if (!Number.isInteger(hospitalId) || hospitalId <= 0) {
      return res.status(400).json({
        error: "Invalid hospital ID"
      });
    }

    if (values.some(value =>
      !Number.isInteger(value) || value < 0
    )) {
      return res.status(400).json({
        error: "All bed values must be non-negative whole numbers"
      });
    }

    if (
      available_beds > total_beds ||
      available_icu_beds > total_icu_beds
    ) {
      return res.status(400).json({
        error: "Available beds cannot exceed total beds"
      });
    }

    const hospital = db.prepare(
      "SELECT id FROM hospitals WHERE id = ?"
    ).get(hospitalId);

    if (!hospital) {
      return res.status(404).json({
        error: "Hospital not found"
      });
    }

    const updateResources = db.transaction(() => {
      db.prepare(`
        INSERT OR IGNORE INTO hospital_resources (hospital_id)
        VALUES (?)
      `).run(hospitalId);

      db.prepare(`
        UPDATE hospital_resources
        SET total_beds = ?,
            available_beds = ?,
            icu_beds = ?,
            available_icu_beds = ?
        WHERE hospital_id = ?
      `).run(
        total_beds,
        available_beds,
        total_icu_beds,
        available_icu_beds,
        hospitalId
      );
    });

    updateResources();

    res.json({
      message: "Hospital resources updated successfully"
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`MedResQ API running at http://localhost:${PORT}`);
});
