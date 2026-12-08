# MediSlot — Clinic Appointment Booking System

ITUE301: Advanced Web Development Frameworks (Set B)  
Tech Stack: **React (Vite)** + **Express.js** + **MongoDB (Mongoose)** · JWT (`jsonwebtoken`), `bcrypt`, `node-cache`, Node.js `EventEmitter`

---

## Project Structure

```text
itue301-exam-24dce034-B/
├── backend/
│   ├── config/          # MongoDB connection (db.js) & node-cache instance (cache.js)
│   ├── controllers/     # Auth, Doctor, and Appointment route handlers
│   ├── events/          # Custom AppointmentEvents (extends EventEmitter)
│   ├── listeners/       # Asynchronous SMS reminder listener
│   ├── middleware/      # requestLogger, authGuard, authorize, validateAppointment, errorHandler
│   ├── models/          # Mongoose schemas: User, Doctor, Appointment
│   ├── routes/          # Express v1 routers (/api/v1/auth, /doctors, /appointments)
│   ├── .env.example
│   ├── package.json
│   ├── seed.js          # Seeds sample doctors + patient & doctor accounts
│   └── server.js        # Express entry point
├── frontend/
│   ├── src/
│   │   ├── components/  # AppointmentCard, NavBar, ProtectedRoute
│   │   ├── context/     # AuthContext ({ user, token, role, login, logout })
│   │   ├── pages/       # LoginPage, BookAppointmentPage, MyAppointmentsPage, DoctorPanel
│   │   ├── App.jsx      # Router + React.lazy/Suspense for DoctorPanel
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   └── package.json
└── README.md
```

---

## MongoDB Setup Steps

1. Install **MongoDB Community Server** (or configure a **MongoDB Atlas** cluster) and ensure the MongoDB service is running on `127.0.0.1:27017`.
2. Create `backend/.env` from `backend/.env.example`:
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/medislot
   JWT_SECRET=your_strong_jwt_secret
   ```
3. Seed initial doctors (including 1 unavailable doctor) and sample login accounts:
   ```bash
   cd backend
   npm run seed
   ```
   **Seeded Accounts:**
   - **Patient:** `patient@medislot.com` / `Patient@123`
   - **Doctor:** `doctor@medislot.com` / `Doctor@123`

---

## Running Backend & Frontend

### Backend (`Express.js`)
```bash
cd backend
npm install
npm start        # or: node server.js
```
The API listens on `http://localhost:5000` with base prefix `/api/v1`.

### Frontend (`React + Vite`)
Create `frontend/.env` from `frontend/.env.example`:
```env
VITE_API_URL=http://localhost:5000/api/v1
```
Then install and start Vite:
```bash
cd frontend
npm install
npm run dev
```

---

## Task 3: Richardson Maturity Model Analysis

This API reaches **Level 2** of the Richardson Maturity Model. It models distinct domain resources with clean noun-based URIs (`/api/v1/doctors`, `/api/v1/appointments`, `/api/v1/appointments/:id/cancel`), uses appropriate HTTP verbs (`GET`, `POST`, `PATCH`) with semantic status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), and stops short of Level 3 because responses do not embed HATEOAS hypermedia action links.

---

## Task 2: Lazy Loading Bundle Size Comparison

Measured by running `npm run build` in `frontend/` before and after wrapping `DoctorPanel` in `React.lazy()` + `Suspense`:

| Build Configuration | Main JS Bundle (`dist/assets/index-*.js`) | Gzipped Size | Separate Lazy Chunk |
| :--- | :---: | :---: | :--- |
| **Before** lazy loading (`DoctorPanel` statically imported) | `275.66 kB` (`index-B9wLSYKm.js`) | `86.45 kB` | None |
| **After** lazy loading (`React.lazy` + `Suspense`) | `274.34 kB` (`index-CnRBgJZu.js`) | `86.56 kB` | `DoctorPanel-CIWfQ99j.js` (`3.24 kB` / `1.31 kB` gzip) |

---

## Task 5: Cache Response-Time Measurements (`GET /api/v1/doctors`)

Measured across 3 cache misses (after invalidation via `PATCH /api/v1/doctors/:id`) and 3 subsequent cache hits using `node-cache` (`stdTTL: 60`, key `'doctors:all'`):

| Run | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| :--- | :---: | :---: |
| Run 1 | 12 | 0 |
| Run 2 | 2 | 1 |
| Run 3 | 3 | 0 |
| **Average** | **5.67 ms** | **0.33 ms** |

**Interpretation:** Serving `GET /api/v1/doctors` from `node-cache` reduces response time by ~94% on average (`0.33 ms` vs `5.67 ms`) because in-memory lookups eliminate MongoDB query serialization and disk/network I/O.

---

## Task 5: Scaling Analysis (3 Instances Behind a Load Balancer)

Running three Express instances behind a load balancer breaks **stateless service design** for all three local mechanisms:
1. **`node-cache` (in-memory):** Each instance maintains its own private cache, so invalidating `'doctors:all'` on Instance A leaves Instances B and C serving stale doctor availability until their TTL expires; replace it with a centralized **Redis** cache shared across all instances.
2. **In-process `EventEmitter`:** Events emitted on Instance A only trigger listeners inside Instance A's process and are lost if that instance crashes; replace it with a durable external message broker/queue such as **BullMQ (Redis)** or **RabbitMQ**.
3. **Application-level slot-clash check:** Concurrent requests for the same doctor, date, and slot routed to two different instances can both pass `findOne()` before either inserts (a TOCTOU race condition); enforce atomicity in the shared database with a **MongoDB partial unique index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` (`partialFilterExpression: { status: { $ne: 'cancelled' } }`) so all API nodes remain truly stateless.
