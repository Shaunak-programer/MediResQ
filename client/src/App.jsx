
import { useState, useEffect } from "react";
import "./App.css";



function App() {
  const [activePage, setActivePage] = useState("Overview");
  const [requests, setRequests] = useState([]);
const [ambulances, setAmbulances] = useState([]);
const [hospitals, setHospitals] = useState([]);
const [loading, setLoading] = useState(true);
const [apiError, setApiError] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState("");

  const [formData, setFormData] = useState({
    patient: "",
    type: "Road Accident",
    location: "",
    priority: "High",
  });
  useEffect(() => {
  const fetchDashboard = async () => {
    try {
      const response = await fetch(
        "http://localhost:5000/api/dashboard"
      );

      if (!response.ok) {
        throw new Error("Failed to load dashboard data");
      }

      const data = await response.json();

      setAmbulances(
        data.ambulances.map((item) => ({
          id: item.vehicle_number,
          dbId: item.id,
isActive: item.is_active === 1,
driverPhone: item.driver_phone || "",
maintenanceNotes: item.maintenance_notes || "",
rawStatus: item.status,
          driver: item.driver_name,
          type: item.ambulance_type,
          status: {
            available: "Available",
            on_mission: "On Mission",
            maintenance: "Maintenance",
          }[item.status] || item.status,
          zone: item.zone,
        }))
      );

      setRequests(
        data.requests.map((item) => ({
          id: item.request_code,
          patient: item.patient_name,
          type: item.emergency_type,
          location: item.location,
          priority:
            item.priority.charAt(0).toUpperCase() +
            item.priority.slice(1),
          status:
            item.status.charAt(0).toUpperCase() +
            item.status.slice(1),
          ambulance: item.ambulance_number || "—",
          time: item.created_at,
        }))
      );

     setHospitals(
  data.hospitals.map((item) => ({
    id: item.id,
    name: item.name,
    zone: item.zone,
    totalBeds: item.total_beds,
    beds: item.available_beds,
    totalIcuBeds: item.total_icu_beds,
    icu: item.available_icu_beds,
    status:
      item.total_beds === 0 && item.total_icu_beds === 0
        ? "Not Updated"
        : item.available_beds > 0 || item.available_icu_beds > 0
        ? "Available"
        : "Full",
  }))
);

      setApiError("");
    } catch (error) {
      console.error("Dashboard loading error:", error);
      setApiError("Unable to connect to MedResQ backend.");
    } finally {
      setLoading(false);
    }
  };

  fetchDashboard();
}, []);

  const notify = (message) => {
    setToast(message);
    setTimeout(() => setToast(""), 2500);
  };

  const availableAmbulances = ambulances.filter(
    (ambulance) => ambulance.status === "Available"
  ).length;

  const activeMissions = requests.filter(
    (request) => request.status === "Dispatched"
  ).length;

  const pendingRequests = requests.filter(
    (request) => request.status === "Pending"
  ).length;

  const filteredRequests = requests.filter((request) =>
    [
      request.id,
      request.patient,
      request.type,
      request.location,
      request.priority,
      request.status,
    ]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const handleInputChange = (event) => {
    setFormData({
      ...formData,
      [event.target.name]: event.target.value,
    });
  };

  
const handleSubmit = async (event) => {
  event.preventDefault();

  if (!formData.patient.trim() || !formData.location.trim()) {
    notify("Please fill in all required fields.");
    return;
  }

  try {
    const response = await fetch("http://localhost:5000/api/requests", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        patient_name: formData.patient.trim(),
        emergency_type: formData.type,
        priority: formData.priority,
        location: formData.location.trim(),
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Failed to create request");
    }

    // Refresh dashboard data from the database
    const dashboardResponse = await fetch(
      "http://localhost:5000/api/dashboard"
    );

    if (!dashboardResponse.ok) {
      throw new Error("Request saved, but dashboard refresh failed.");
    }

    const dashboardData = await dashboardResponse.json();

    setRequests(
      dashboardData.requests.map((item) => ({
        id: item.request_code,
        patient: item.patient_name,
        type: item.emergency_type,
        location: item.location,
        priority:
          item.priority.charAt(0).toUpperCase() +
          item.priority.slice(1),
        status:
          item.status.charAt(0).toUpperCase() +
          item.status.slice(1),
        ambulance: item.ambulance_number || "—",
        time: item.created_at,
      }))
    );

    setFormData({
      patient: "",
      type: "Road Accident",
      location: "",
      priority: "High",
    });

    setShowModal(false);
    notify("Emergency request saved successfully!");

  } catch (error) {
    console.error("Create request error:", error);
    notify(error.message || "Unable to create emergency request.");
  }
};

 
const dispatchAmbulance = async (requestId) => {
  try {
    const response = await fetch(
      `http://localhost:5000/api/requests/${requestId}/dispatch`,
      {
        method: "POST",
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Dispatch failed");
    }

    const dashboardResponse = await fetch(
      "http://localhost:5000/api/dashboard"
    );

    if (!dashboardResponse.ok) {
      throw new Error("Dispatch saved, but dashboard refresh failed.");
    }

    const dashboardData = await dashboardResponse.json();

    setAmbulances(
      dashboardData.ambulances.map((item) => ({
        id: item.vehicle_number,
        dbId: item.id,
isActive: item.is_active === 1,
driverPhone: item.driver_phone || "",
maintenanceNotes: item.maintenance_notes || "",
rawStatus: item.status,
        driver: item.driver_name,
        type: item.ambulance_type,
        status: {
          available: "Available",
          on_mission: "On Mission",
          maintenance: "Maintenance",
        }[item.status] || item.status,
        zone: item.zone,
      }))
    );

    setRequests(
      dashboardData.requests.map((item) => ({
        id: item.request_code,
        patient: item.patient_name,
        type: item.emergency_type,
        location: item.location,
        priority:
          item.priority.charAt(0).toUpperCase() +
          item.priority.slice(1),
        status:
          item.status.charAt(0).toUpperCase() +
          item.status.slice(1),
        ambulance: item.ambulance_number || "—",
        time: item.created_at,
      }))
    );

    notify(`${data.ambulance} assigned successfully.`);

  } catch (error) {
    console.error("Dispatch error:", error);
    notify(error.message || "Unable to dispatch ambulance.");
  }
};


  
const completeRequest = async (requestId) => {
  try {
    const response = await fetch(
      `http://localhost:5000/api/requests/${requestId}/complete`,
      {
        method: "POST",
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Failed to complete mission");
    }

    const dashboardResponse = await fetch(
      "http://localhost:5000/api/dashboard"
    );

    if (!dashboardResponse.ok) {
      throw new Error("Mission completed, but dashboard refresh failed.");
    }

    const dashboardData = await dashboardResponse.json();

    setAmbulances(
      dashboardData.ambulances.map((item) => ({
        id: item.vehicle_number,
        dbId: item.id,
isActive: item.is_active === 1,
driverPhone: item.driver_phone || "",
maintenanceNotes: item.maintenance_notes || "",
rawStatus: item.status,
        driver: item.driver_name,
        type: item.ambulance_type,
        status: {
          available: "Available",
          on_mission: "On Mission",
          maintenance: "Maintenance",
        }[item.status] || item.status,
        zone: item.zone,
      }))
    );

    setRequests(
      dashboardData.requests.map((item) => ({
        id: item.request_code,
        patient: item.patient_name,
        type: item.emergency_type,
        location: item.location,
        priority:
          item.priority.charAt(0).toUpperCase() +
          item.priority.slice(1),
        status:
          item.status.charAt(0).toUpperCase() +
          item.status.slice(1),
        ambulance: item.ambulance_number || "—",
        time: item.created_at,
      }))
    );

    notify("Emergency mission completed successfully!");

  } catch (error) {
    console.error("Completion error:", error);
    notify(error.message || "Unable to complete mission.");
  }
};


  const navigation = [
    { name: "Overview", icon: "▦" },
    { name: "Emergency Requests", icon: "🚨" },
    { name: "Ambulances", icon: "🚑" },
    { name: "Hospitals", icon: "🏥" },
  ];

  const getStatusClass = (status) => {
    return status.toLowerCase().replaceAll(" ", "-");
  };

  const renderRequestsTable = () => (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>Request ID</th>
            <th>Patient</th>
            <th>Emergency Type</th>
            <th>Location</th>
            <th>Priority</th>
            <th>Status</th>
            <th>Ambulance</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {filteredRequests.map((request) => (
            <tr key={request.id}>
              <td className="request-id">{request.id}</td>
              <td>{request.patient}</td>
              <td>{request.type}</td>
              <td>{request.location}</td>
              <td>
                <span
                  className={`status-badge ${getStatusClass(
                    request.priority
                  )}`}
                >
                  {request.priority}
                </span>
              </td>
              <td>
                <span
                  className={`status-badge ${getStatusClass(
                    request.status
                  )}`}
                >
                  {request.status}
                </span>
              </td>
              <td>{request.ambulance}</td>
              <td>
                {request.status === "Pending" && (
                  <button
                    className="dispatch-btn"
                    onClick={() => dispatchAmbulance(request.id)}
                  >
                    Dispatch
                  </button>
                )}

                {request.status === "Dispatched" && (
                  <button
                    className="complete-btn"
                    onClick={() => completeRequest(request.id)}
                  >
                    Complete
                  </button>
                )}

                {request.status === "Completed" && (
                  <span className="completed-label">Done</span>
                )}
              </td>
            </tr>
          ))}

          {filteredRequests.length === 0 && (
            <tr>
              <td colSpan="8" className="empty-state">
                No emergency requests found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );

  const renderAmbulances = () => (
  <div className="ambulance-grid">
    {ambulances.map((ambulance) => (
      <div className="ambulance-card" key={ambulance.id}>
        <div className="ambulance-card-top">
          <div className="ambulance-icon">🚑</div>

          <span
            className={`status-badge ${
              !ambulance.isActive
                ? "inactive"
                : getStatusClass(ambulance.status)
            }`}
          >
            {!ambulance.isActive ? "Out of Service" : ambulance.status}
          </span>
        </div>

        <h3>{ambulance.id}</h3>
        <p className="driver-name">{ambulance.driver}</p>

        <div className="ambulance-details">
          <p>
            <span>Type</span>
            <strong>{ambulance.type}</strong>
          </p>
          <p>
            <span>Zone</span>
            <strong>{ambulance.zone}</strong>
          </p>
          <p>
            <span>Driver Phone</span>
            <strong>{ambulance.driverPhone || "Not provided"}</strong>
          </p>

          {ambulance.status === "Maintenance" && (
            <p>
              <span>Maintenance Notes</span>
              <strong>{ambulance.maintenanceNotes || "Not specified"}</strong>
            </p>
          )}
        </div>

        <div className="ambulance-actions">
          <button onClick={() => editAmbulance(ambulance)}>Edit</button>

          <button
            onClick={() => changeAmbulanceStatus(ambulance)}
            disabled={ambulance.status === "On Mission" || !ambulance.isActive}
          >
            {ambulance.status === "Maintenance"
              ? "Mark Available"
              : "Set Maintenance"}
          </button>

          <button
            onClick={() => toggleAmbulanceActive(ambulance)}
            disabled={ambulance.status === "On Mission"}
          >
            {ambulance.isActive ? "Deactivate" : "Reactivate"}
          </button>
        </div>
      </div>
    ))}
  </div>
);
const addAmbulance = async () => {
  const vehicle_number = prompt("Enter ambulance number:");
  if (!vehicle_number) return;

  const driver_name = prompt("Enter driver name:");
  if (!driver_name) return;

  const driver_phone = prompt("Enter driver phone number:") || "";

  const ambulance_type = prompt(
    "Enter type (Advanced Life Support / Basic Life Support):"
  );
  if (!ambulance_type) return;

  const zone = prompt("Enter zone:");
  if (!zone) return;

  try {
    const response = await fetch("http://localhost:5000/api/ambulances", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        vehicle_number,
        driver_name,
        driver_phone,
        ambulance_type,
        zone,
      }),
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Failed to add ambulance");

    alert("Ambulance added successfully!");
    window.location.reload();
  } catch (error) {
    alert(error.message);
  }
};

const editAmbulance = async (ambulance) => {
  const vehicle_number = prompt("Ambulance number:", ambulance.id);
  if (!vehicle_number) return;

  const driver_name = prompt("Driver name:", ambulance.driver);
  if (!driver_name) return;

  const driver_phone = prompt("Driver phone:", ambulance.driverPhone);
  if (driver_phone === null) return;

  const ambulance_type = prompt("Ambulance type:", ambulance.type);
  if (!ambulance_type) return;

  const zone = prompt("Zone:", ambulance.zone);
  if (!zone) return;

  try {
    const response = await fetch(
      `http://localhost:5000/api/ambulances/${ambulance.dbId}`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vehicle_number,
          driver_name,
          driver_phone,
          ambulance_type,
          zone,
        }),
      }
    );

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Failed to edit ambulance");

    alert("Ambulance updated successfully!");
    window.location.reload();
  } catch (error) {
    alert(error.message);
  }
};

const changeAmbulanceStatus = async (ambulance) => {
  const isMaintenance = ambulance.status === "Maintenance";

  const maintenance_notes = isMaintenance
    ? ""
    : prompt("Enter maintenance reason:");
  if (maintenance_notes === null) return;

  try {
    const response = await fetch(
      `http://localhost:5000/api/ambulances/${ambulance.dbId}/status`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: isMaintenance ? "available" : "maintenance",
          maintenance_notes,
        }),
      }
    );

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Failed to update status");

    window.location.reload();
  } catch (error) {
    alert(error.message);
  }
};

const toggleAmbulanceActive = async (ambulance) => {
  const action = ambulance.isActive ? "deactivate" : "reactivate";

  if (!window.confirm(`Are you sure you want to ${action} ${ambulance.id}?`)) {
    return;
  }

  try {
    const response = await fetch(
      `http://localhost:5000/api/ambulances/${ambulance.dbId}/active`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !ambulance.isActive }),
      }
    );

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Failed to update ambulance");

    window.location.reload();
  } catch (error) {
    alert(error.message);
  }
};
  const updateHospitalResources = async (hospital) => {
  const totalBeds = prompt("Enter total general beds:", hospital.totalBeds);
  if (totalBeds === null) return;

  const availableBeds = prompt("Enter available general beds:", hospital.beds);
  if (availableBeds === null) return;

  const totalIcuBeds = prompt("Enter total ICU beds:", hospital.totalIcuBeds);
  if (totalIcuBeds === null) return;

  const availableIcuBeds = prompt("Enter available ICU beds:", hospital.icu);
  if (availableIcuBeds === null) return;

  try {
    const response = await fetch(
      `http://localhost:5000/api/hospitals/${hospital.id}/resources`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          total_beds: Number(totalBeds),
          available_beds: Number(availableBeds),
          total_icu_beds: Number(totalIcuBeds),
          available_icu_beds: Number(availableIcuBeds),
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Failed to update resources");
    }

    const dashboardResponse = await fetch(
      "http://localhost:5000/api/dashboard"
    );
    const dashboardData = await dashboardResponse.json();

    setHospitals(
      dashboardData.hospitals.map((item) => ({
        id: item.id,
        name: item.name,
        zone: item.zone,
        totalBeds: item.total_beds,
        beds: item.available_beds,
        totalIcuBeds: item.total_icu_beds,
        icu: item.available_icu_beds,
        status:
          item.total_beds === 0 && item.total_icu_beds === 0
            ? "Not Updated"
            : item.available_beds > 0 || item.available_icu_beds > 0
            ? "Available"
            : "Full",
      }))
    );

    notify("Hospital resources updated successfully!");
  } catch (error) {
    notify(error.message);
  }
};

  const renderHospitals = () => (
    <div className="hospital-grid">
      {hospitals.map((hospital) => (
        <div className="hospital-card" key={hospital.id}>
          <div className="hospital-icon">🏥</div>

          <div className="hospital-heading">
            <h3>{hospital.name}</h3>
            <span
              className={`status-badge ${getStatusClass(hospital.status)}`}
            >
              {hospital.status}
            </span>
          </div>

          <p className="hospital-zone">{hospital.zone}</p>

          <div className="hospital-resources">
  <div>
    <strong>
  {hospital.beds ?? "—"} / {hospital.totalBeds ?? "—"}
</strong>
<span>Available / Total General Beds</span>
  </div>

  <div>
    <strong>
  {hospital.icu ?? "—"} / {hospital.totalIcuBeds ?? "—"}
</strong>
<span>Available / Total ICU Beds</span>
  </div>
</div>

<button
  className="primary-btn"
  onClick={() => updateHospitalResources(hospital)}
>
  Update Resources
</button>
        </div>
      ))}
    </div>
  );

  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">✚</div>
          <div>
            <h2>
              Med<span>ResQ</span>
            </h2>
            <p>Emergency Response System</p>
          </div>
        </div>

        <div className="nav-label">MAIN MENU</div>

        <nav className="navigation">
          {navigation.map((item) => (
            <button
              key={item.name}
              className={`nav-item ${
                activePage === item.name ? "active" : ""
              }`}
              onClick={() => setActivePage(item.name)}
            >
              <span>{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="system-status">
            <span className="online-dot"></span>
            System Operational
          </div>
          <p>MedResQ © 2026</p>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="breadcrumb">MedResQ / {activePage}</p>
            <h1>{activePage}</h1>
          </div>

          <div className="topbar-right">
            <span className="admin-avatar">AD</span>
            <div className="admin-info">
              <strong>Administrator</strong>
              <span>Control Centre</span>
            </div>
          </div>
        </header>

        <div className="page-content">
          {loading && <p>Loading MedResQ data...</p>}

{apiError && (
  <p style={{ color: "red" }}>{apiError}</p>
)}
          {activePage === "Overview" && (
            <>
              <div className="welcome-section">
                <div>
                  <h2>Emergency Response Dashboard</h2>
                  <p>
                    Monitor emergency requests, ambulance availability and
                    hospital resources.
                  </p>
                </div>

                <button
                  className="primary-btn"
                  onClick={() => setShowModal(true)}
                >
                  + New Emergency
                </button>
              </div>

              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon red">🚨</div>
                  <p>Total Emergencies</p>
                  <h2>{requests.length}</h2>
                  <span>Registered requests</span>
                </div>

                <div className="stat-card">
                  <div className="stat-icon green">🚑</div>
                  <p>Available Ambulances</p>
                  <h2>{availableAmbulances}</h2>
                  <span>Ready for dispatch</span>
                </div>

                <div className="stat-card">
                  <div className="stat-icon orange">⏱</div>
                  <p>Active Missions</p>
                  <h2>{activeMissions}</h2>
                  <span>Currently dispatched</span>
                </div>

                <div className="stat-card">
                  <div className="stat-icon blue">🏥</div>
                  <p>Partner Hospitals</p>
                  <h2>{hospitals.length}</h2>
                  <span>Registered hospitals</span>
                </div>
              </div>

              <div className="section-heading">
                <div>
                  <h2>Recent Emergency Requests</h2>
                  <p>Latest emergency activity</p>
                </div>

                <button
                  className="text-btn"
                  onClick={() => setActivePage("Emergency Requests")}
                >
                  View All →
                </button>
              </div>

              <div className="panel">
                {renderRequestsTable()}
              </div>

              <div className="overview-bottom">
                <div className="panel overview-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Ambulance Fleet</h3>
                      <p>Current fleet availability</p>
                    </div>
                    <button
                      className="text-btn"
                      onClick={() => setActivePage("Ambulances")}
                    >
                      View All
                    </button>
                  </div>

                  {ambulances.slice(0, 3).map((ambulance) => (
                    <div className="fleet-row" key={ambulance.id}>
                      <span className="fleet-icon">🚑</span>
                      <div className="fleet-info">
                        <strong>{ambulance.id}</strong>
                        <span>{ambulance.driver}</span>
                      </div>
                      <span
                        className={`status-badge ${getStatusClass(
                          ambulance.status
                        )}`}
                      >
                        {ambulance.status}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="panel overview-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Hospital Resources</h3>
                      <p>Available medical resources</p>
                    </div>
                    <button
                      className="text-btn"
                      onClick={() => setActivePage("Hospitals")}
                    >
                      View All
                    </button>
                  </div>

                  {hospitals.map((hospital) => (
                    <div className="hospital-resource-row" key={hospital.id}>
                      <div className="resource-hospital-icon">🏥</div>
                      <div className="resource-info">
                        <strong>{hospital.name}</strong>
                        <span>
                          {hospital.beds} General Beds · {hospital.icu} ICU
                          Beds
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {activePage === "Emergency Requests" && (
            <>
              <div className="welcome-section">
                <div>
                  <h2>Emergency Requests</h2>
                  <p>Manage and track incoming emergency requests.</p>
                </div>

                <button
                  className="primary-btn"
                  onClick={() => setShowModal(true)}
                >
                  + New Emergency
                </button>
              </div>

              <div className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>All Requests</h3>
                    <p>{pendingRequests} requests awaiting dispatch</p>
                  </div>

                  <input
                    className="search-input"
                    type="text"
                    placeholder="Search requests..."
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                  />
                </div>

                {renderRequestsTable()}
              </div>
            </>
          )}

          {activePage === "Ambulances" && (
            <>
              <div className="welcome-section">
  <div>
    <h2>Ambulance Fleet</h2>
    <p>Monitor ambulance status and availability.</p>
  </div>

  <button className="add-ambulance-btn" onClick={addAmbulance}>
    + Add Ambulance
  </button>
</div>

              <div className="stats-grid">
                <div className="stat-card">
                  <p>Total Ambulances</p>
                  <h2>{ambulances.length}</h2>
                </div>

                <div className="stat-card">
                  <p>Available</p>
                  <h2>{availableAmbulances}</h2>
                </div>

                <div className="stat-card">
                  <p>On Mission</p>
                  <h2>
                    {
                      ambulances.filter(
                        (item) => item.status === "On Mission"
                      ).length
                    }
                  </h2>
                </div>

                <div className="stat-card">
                  <p>Maintenance</p>
                  <h2>
                    {
                      ambulances.filter(
                        (item) => item.status === "Maintenance"
                      ).length
                    }
                  </h2>
                </div>
              </div>

              {renderAmbulances()}
            </>
          )}

          {activePage === "Hospitals" && (
            <>
              <div className="welcome-section">
                <div>
                  <h2>Partner Hospitals</h2>
                  <p>Hospital availability and medical resources.</p>
                </div>
              </div>

              {renderHospitals()}
            </>
          )}
        </div>
      </main>

      {showModal && (
        <div
          className="modal-overlay"
          onClick={() => setShowModal(false)}
        >
          <div
            className="modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h2>New Emergency Request</h2>
                <p>Enter the emergency details below.</p>
              </div>

              <button
                className="close-btn"
                onClick={() => setShowModal(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>Patient Name / ID</label>
              <input
                type="text"
                name="patient"
                placeholder="Enter patient name or ID"
                value={formData.patient}
                onChange={handleInputChange}
                required
              />

              <label>Emergency Type</label>
              <select
                name="type"
                value={formData.type}
                onChange={handleInputChange}
              >
                <option>Road Accident</option>
                <option>Cardiac Emergency</option>
                <option>Breathing Difficulty</option>
                <option>Fire Accident</option>
                <option>Medical Emergency</option>
                <option>Other</option>
              </select>

              <label>Emergency Location</label>
              <input
                type="text"
                name="location"
                placeholder="Enter emergency location"
                value={formData.location}
                onChange={handleInputChange}
                required
              />

              <label>Priority Level</label>
              <select
                name="priority"
                value={formData.priority}
                onChange={handleInputChange}
              >
                <option>Critical</option>
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
              </select>

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="primary-btn">
                  Create Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

export default App;
