# MediResQ
# MedResQ — Emergency Response & Resource Management System

\<p align="center">   \<strong>A centralized platform for emergency coordination, ambulance management, and hospital resource monitoring.\</strong> \</p>

\<p align="center">   \<a href="[https://mediresq-2.onrender.com](https://mediresq-2.onrender.com)">Live Application\</a> •   \<a href="[https://mediresq-1.onrender.com/api/dashboard](https://mediresq-1.onrender.com/api/dashboard)">Backend API\</a> \</p>

---

## Overview

**MedResQ** is a web-based emergency response and resource management system designed to simplify coordination between emergency callers, dispatchers, ambulance services, and hospitals.

The platform provides a centralized dashboard to monitor ambulance availability, manage emergency requests, coordinate dispatch operations, and track hospital resources.

The objective is to demonstrate how a unified digital platform can improve visibility, communication, and coordination during emergency response workflows.

## Key Features

### 1. Emergency Request Management

- Create and manage emergency requests.
- Record patient and emergency information.
- Categorize emergencies by type and priority.
- Track emergency request statuses.

### 2. Ambulance Management

- View registered ambulances.
- Monitor ambulance availability and operational status.
- View ambulance type, vehicle number, driver, and assigned zone.
- Update ambulance information and status.

### 3. Hospital Resource Management

- View registered hospitals and their locations.
- Monitor total and available general beds.
- Track ICU bed availability.
- Monitor ventilator availability and staff resources.
- Update hospital resource information.

### 4. Dispatch Management

- Manage ambulance dispatch operations.
- Assign available ambulances to emergency requests.
- Track active missions.
- Update mission and emergency statuses.

### 5. Centralized Dashboard

- View total emergency requests.
- Monitor available ambulances.
- Track active missions.
- View registered partner hospitals.
- Access emergency, ambulance, and hospital information from one interface.

## Technology Stack

| Layer             | Technologies        |
| ----------------- | ------------------- |
| Frontend          | React 19, Vite      |
| Styling           | CSS                 |
| Backend           | Node.js, Express.js |
| Database          | SQLite              |
| Database Driver   | better-sqlite3      |
| API Communication | REST API            |
| Version Control   | Git, GitHub         |
| Deployment        | Render              |

## System Architecture

```text
             USER
               |
               v
      React Frontend (Vite)
               |
               | REST API Requests
               v
       Express.js Backend
               |
               v
          SQLite Database
               |
       +-------+-------+
       |       |       |
    Ambulances Hospitals Requests
       |       |       |
       +-------+-------+
               |
               v
       Dashboard & Dispatch
```

## Project Structure

```text
MediResQ/
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   ├── database/
│   │   ├── db.js
│   │   ├── test-db.js
│   │   └── medresq.db
│   ├── server.js
│   └── package.json
│
├── .gitignore
└── README.md
```

*Note: The SQLite database file is generated locally and is not included in the Git repository.*

## Installation & Local Setup

### Prerequisites

Install the following before running the project:

- Node.js
- npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/Shaunak-programer/MediResQ.git
```

### 2. Navigate to the project

```bash
cd MediResQ
```

### 3. Install backend dependencies

```bash
cd server
npm install
```

### 4. Start the backend

```bash
npm start
```

The backend runs on:

```text
http://localhost:5000
```

### 5. Install frontend dependencies

Open a second terminal:

```bash
cd MediResQ/client
npm install
```

### 6. Start the frontend

```bash
npm run dev
```

The frontend runs on:

```text
http://localhost:5173
```

The frontend uses `http://localhost:5000` as its default local API address. For a different backend address, configure the `VITE_API_URL` environment variable.

## Deployment

MedResQ is deployed using Render.

| Component | Deployment         |
| --------- | ------------------ |
| Frontend  | Render Static Site |
| Backend   | Render Web Service |
| Database  | SQLite             |

### Live Links

**Frontend Application**

[https://mediresq-2.onrender.com](https://mediresq-2.onrender.com)

**Backend API**

[https://mediresq-1.onrender.com](https://mediresq-1.onrender.com)

**Dashboard API Endpoint**

[https://mediresq-1.onrender.com/api/dashboard](https://mediresq-1.onrender.com/api/dashboard)

### Deployment Configuration

**Frontend**

- Root Directory: `client`
- Build Command: `npm install && npm run build`
- Publish Directory: `dist`
- Environment Variable:

```env
VITE_API_URL=https://mediresq-1.onrender.com
```

**Backend**

- Root Directory: `server`
- Build Command: `npm install`
- Start Command: `npm start`

## Database

MedResQ currently uses SQLite with the `better-sqlite3` package.

The database manages information related to:

- Users and roles
- Ambulances
- Hospitals
- Hospital resources
- Emergency requests
- Dispatch assignments
- Missions
- Patient vitals

The database schema and initial demonstration data are initialized by the backend when it starts.

## Important Limitations

This project is currently an academic demonstration and prototype.

- The backend uses the free Render hosting tier, which may sleep after periods of inactivity.
- The free backend uses an ephemeral filesystem. SQLite data may be lost when the service restarts or is redeployed.
- Initial requests may take longer while the backend wakes up.
- Demonstration data should not be treated as real patient or hospital information.
- The platform has not been validated or approved for real-world emergency dispatch.
- Reliable production deployment would require persistent database storage, security hardening, authentication and authorization validation, monitoring, and operational integration with emergency services.

**MedResQ must not be used as a substitute for official emergency services.**

## Future Enhancements

Potential future improvements include:

- Real-time ambulance location tracking.
- GPS-based ambulance and hospital mapping.
- Live dispatch notifications.
- Persistent cloud database integration.
- Secure authentication and role-based authorization.
- Hospital and ambulance communication integration.
- Emergency analytics and reporting.
- Mobile application support.

## Project Information

**Project Name:** MedResQ
**Category:** Emergency Response & Resource Management
**Project Type:** Full-Stack Web Application
**Frontend:** React.js
**Backend:** Node.js and Express.js
**Database:** SQLite
**Deployment:** Render

**GitHub Repository:**
[https://github.com/Shaunak-programer/MediResQ](https://github.com/Shaunak-programer/MediResQ)

---

\<p align="center">
&#x20; \<strong>MedResQ — Connecting Emergency Response with Better Coordination.\</strong>
\</p>

