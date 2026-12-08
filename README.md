# 1. SwiftParcel Courier Booking and Tracking

ITUE301 / Set A / Roll 24ce061 / Batch c1.

## 2. Project description

Customers register, log in, book parcels and view their own deliveries. Agents update
parcel status through the API. The system replaces telephone booking and spreadsheet tracking.
The Agent Panel includes working parcel status updates and hub availability controls.
The paper says 3 hours; your preparation target is 2 hours.

## 3. Technologies used

1. React displays pages. Vite starts the frontend and creates production bundles.
2. React Router changes pages without full reloads. Context shares login state.
3. Node.js runs JavaScript on the server. Express handles HTTP requests.
4. MongoDB Atlas stores documents. Mongoose validates them and handles queries.
5. bcrypt hashes passwords. jsonwebtoken creates and verifies one-hour JWT tokens.
6. node-cache keeps hubs in memory for 60 seconds. EventEmitter starts notification work.
7. dotenv reads private configuration. cors allows the frontend to access the API.

## 4. Project folder structure

```text
AWF_Practical_Exam/
  .gitignore                    excludes secrets, packages and generated files
  .env.example                  overview of environment values
  README.md                     complete revision guide
  frontend/
    .env.example                API address example
    index.html                  HTML root for React
    vite.config.js              React plugin and automatic JSX transformation
    package.json                commands and dependencies
    package-lock.json           exact package versions
    src/
      main.jsx                  mounts Router, AuthProvider and App
      App.jsx                   routes and lazy AgentPanel
      AuthContext.jsx           customer, token, role, login and logout
      api.js                    fetch helper and Authorization header
      style.css                 forms, cards and colours
      components/
        NavBar.jsx              Link navigation and logout
        ProtectedRoute.jsx      login and role redirects
        ParcelCard.jsx          six values, badge, EXPRESS tag and Cancel
      pages/
        LoginPage.jsx           login and registration
        BookParcelPage.jsx      form, live estimate and booking
        MyParcelsPage.jsx       fetch, loading, error, filter and cancel
        AgentPanel.jsx          agent status form and hub availability controls
  backend/
    .env.example                database, JWT secret and port example
    package.json                start and seed commands
    package-lock.json           exact package versions
    server.js                   middleware, MongoDB connection and server
    seed.js                     three hubs, one initially closed
    check.js                    checks without a database
    measure.js                  real database/API checks and measurements
    audit.js                    additional isolation, index and error checks
    models/
      Customer.js               customer fields and validation
      Hub.js                    hub fields and pincode validation
      Parcel.js                 parcel fields, references and compound index
    middleware/
      requestLogger.js          final HTTP status and elapsed time
      authGuard.js              JWT verification
      authorize.js              allowed role check
      validateParcel.js         input checks before database calls
      notFound.js               structured 404 response
      errorHandler.js           safe database and server errors
    routes/api.js               all eight endpoints and business rules
    events/parcelEvents.js      custom shared EventEmitter
    listeners/notificationListener.js   two-second simulated SMS
  evidence/                     build logs, check results and report checklist
    SwiftParcel.postman_collection.json   importable requests without credentials
    prepare_report.py           rebuilds PDF after real screenshots are added
  output/pdf/24ce061_SetA_Report.pdf       evidence report (draft until complete)
```

Private `.env`, `node_modules`, `frontend/dist` and `tmp` are ignored by Git.
Login is kept in memory for simplicity; refreshing the page requires login again.

## 5. Installation steps

1. Install Node.js (20.19+ or 22.12+) and Git if missing. Open PowerShell in a parent folder.
   To download the source, run these commands in order, waiting for each to finish:

   ```powershell
   git clone https://github.com/1205Shreya/itue301-exam-24ce061-c1.git
   cd itue301-exam-24ce061-c1
   ```

   `git clone` downloads the project; `cd` enters it. Skip cloning if you already
   have this project open. On this computer the root is
   `C:\Users\Lenovo\Desktop\AWF_Practical_Exam`.

2. In Atlas create a cluster, create a database user and allow your current IP
   under Network Access. Choose Connect > Drivers and copy its connection string.
   Use database name `swiftparcel`. URL-encode special characters in the password.

3. In the project root, run:

   ```powershell
   cd backend
   npm.cmd install
   Copy-Item .env.example .env
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   notepad .env
   ```

   `npm.cmd install` downloads backend packages. `Copy-Item` creates private config;
   **skip copying if your `.env` is already configured**. The Node command prints a
   random secret. In Notepad set `MONGO_URI` to your Atlas URI, `JWT_SECRET` to the
   generated secret and `PORT=5000`. Save and close. Never commit the real `.env`.

4. Still in `backend`, run:

   ```powershell
   npm.cmd run seed
   ```

   It inserts Anand, Ahmedabad and Surat hubs without deleting existing data.
   Surat is initially closed. Expect `Three hubs ready; existing hubs were preserved.`

5. Install and configure the frontend:

   ```powershell
   cd ../frontend
   npm.cmd install
   Copy-Item .env.example .env
   ```

   Keep `VITE_API_URL=http://localhost:5000/api/v1`. Skip copying an existing config.
   Restart Vite when changing the value. No local MongoDB service is needed for Atlas.

## 6. How to run the project

1. Open terminal 1 in the project root; start the backend first:

   ```powershell
   cd backend
   npm.cmd start
   ```

   `node server.js` also works. Expect `MongoDB connected` and
   `SwiftParcel API on port 5000`. Keep the terminal open.

2. Open terminal 2 in the project root:

   ```powershell
   cd frontend
   npm.cmd run dev
   ```

   Open the Local URL Vite prints, normally `http://127.0.0.1:5173`.
   If that port is busy Vite may print another port.

3. Create an account and log in. Book an express parcel of 2 kg to Vadodara.
   Expect ₹135 and a tracking ID. Open My parcels, filter and cancel a booked card.

4. For an agent, register another account normally. In Atlas Data Explorer/Compass,
   change that account's `role` in `swiftparcel.Customer` to `agent`. Log in again
   to obtain the new role in its JWT. Registration always ignores client-supplied roles.

5. Optional verification in `backend`:

   ```powershell
   node check.js
   node measure.js
   ```

   The first checks schemas/middleware without a database. The second requires
   Atlas and seeded hubs; it creates demo users/parcels, directly promotes its own
   generated agent and briefly toggles/restores one hub to measure invalidation.
   Use your exam database. It writes real HTTP timings to
   `evidence/api-measurements.json` and private credentials to ignored `tmp/demo-login.txt`.
   These timings are from Node fetch, **not Postman**.

6. Production build and preview, in `frontend`:

   ```powershell
   npm.cmd run build
   npm.cmd run preview
   ```

   Open the printed preview URL, normally `http://127.0.0.1:4173`.
   Use production preview for lazy-chunk Network evidence.

7. Troubleshooting: check Atlas URI, password and IP allowlist if MongoDB cannot
   connect. A 401 requires login again; 403 means wrong role or ownership.
   A closed origin hub cannot accept a booking.

## 7. Application flow

1. Register sends details to Express, which hashes the password and stores the customer.
2. Login checks the password and returns a JWT and safe customer fields.
3. Context shares login data; ProtectedRoute guards the pages.
4. Booking loads hubs and displays a live estimate. Submit sends the controlled form.
5. Express checks JWT, role, input and hub, then computes the true charge.
6. MongoDB saves a parcel. The event listener schedules a simulated SMS.
7. The API returns 201 immediately; notification completion logs about two seconds later.
8. MyParcels loads only this customer's parcels. Filtering needs no new API request.
9. Cancel replaces one parcel in React state using the PATCH response.

## 8. Code flow

1. `server.js` reads config and registers the notification listener once. It installs
   logger, CORS, JSON parser, router, 404 handler and error handler in that order.
   It connects to MongoDB and creates indexes before accepting requests.
2. `index.html` loads `main.jsx`, which starts BrowserRouter, AuthProvider and App.
3. App chooses the page. The page calls `api.js`, which adds the Bearer header.
4. `authGuard` verifies the JWT and attaches `{ id, role }`. `authorize` checks roles.
5. A route calls a Mongoose model, receives database data, and sends JSON to React.
6. React updates state and redraws. ParcelCard receives props and calls its parent
   onCancel callback; ParcelCard itself never calls the API.
7. Express 5 forwards errors thrown by async routes to the final error handler.

## 9. Important functions

1. `login(data)` fills shared auth state; `logout()` clears it.
2. `ProtectedRoute` redirects missing tokens to `/` and wrong agent roles to `/my-parcels`.
3. `api()` sends requests and throws an error with HTTP status on failure.
4. `submit()` in LoginPage registers/logs in; in BookParcelPage it posts a booking.
5. `load()` in useEffect retrieves hubs or parcels when that page opens.
6. `cancel(trackingId)` finds the database ID, sends PATCH and replaces one item.
7. `estimate` and `filtered` are derived during render instead of separate state.
8. `publicCustomer()` selects safe fields; no response returns a password hash.
9. `requestLogger()` uses `finish` to log final response status and milliseconds.
10. `authGuard()` checks JWT; `authorize(...roles)` checks permission.
11. `validateParcel()` rejects invalid data before any database call.
12. `errorHandler()` maps validation to 400, duplicate keys to 409 and bad IDs to 400.
13. `start()` connects the database and starts the server; `seed()` inserts hubs.
14. `parcelEvents.emit()` calls the listener; `setTimeout()` schedules the delayed log.
    Both listener stages catch errors. EventEmitter itself calls listeners synchronously.
15. `lazy()` imports AgentPanel on demand; Suspense displays `Loading agent tools…`.
16. AgentPanel's `updateStatus()` submits a tracking ID and the next status.
    `toggleHub()` calls PATCH and replaces that hub in state. The backend still
    requires the agent role and rejects skipped or backward status changes.

Charge is `Math.round((50 + 20 * weightKg) * multiplier)`. Multiplier is 1.5 for
express and 1 for standard. The backend ignores client-supplied charge and status.

## 10. API endpoints

Base URL: `http://localhost:5000/api/v1`. Send JSON with `Content-Type: application/json`.
Protected calls need `Authorization: Bearer YOUR_LOGIN_TOKEN`.

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | /auth/register | Public | Create a customer; 201 |
| POST | /auth/login | Public | Return JWT valid for 1 hour |
| GET | /hubs | Public | Hub list, X-Cache MISS/HIT |
| PATCH | /hubs/:id | Agent | Toggle operational flag, invalidate cache |
| POST | /parcels | Customer | Book; return 201 and tracking ID |
| GET | /parcels/my | Customer | Own parcels, newest first, populated hub |
| PATCH | /parcels/:id/cancel | Owner | Cancel only while booked |
| PATCH | /parcels/:id/status | Agent | Move forward exactly one step |

Register body: `{"name":"Shreya","email":"shreya@example.com","password":"exam-pass-123","phone":"9876543210"}`.
Login body: `{"email":"shreya@example.com","password":"exam-pass-123"}`.
Booking body: `{"originHubId":"ID_FROM_GET_HUBS","destinationCity":"Vadodara","weightKg":2,"serviceType":"express"}`.
Replace the example hub ID with an actual ID from GET /hubs.
Status body: `{"status":"in-transit"}`. Cancel and hub toggle need no body.
`:id` is the MongoDB `_id`. The agent status endpoint also accepts the visible
`SP...` tracking ID so agents can use the same identifier customers see.

In Postman choose Import and select `evidence/SwiftParcel.postman_collection.json`.
Set its email/password and agentEmail/agentPassword variables locally. Run register,
customer login and GET hubs first. The collection saves token, hubId and parcelId
automatically from responses. Register the agent separately and promote it directly
in Atlas before agent login. Do not export configured passwords or tokens to Git.

Codes: 200 success; 201 created; 400 invalid data/ID/status; 401 invalid/missing/expired
token; 403 forbidden; 404 missing resource; 409 duplicate email; 500 unexpected error.
Errors return `{ "success": false, "message": "..." }`; schema errors add an `errors` list.

**Richardson Maturity Model: Level 2.** Resource URLs, HTTP methods and meaningful
status codes are used. Level 3 hypermedia links are not provided.

## 11. Database flow

1. Exact collection names: `Customer`, `Hub`, `Parcel`. All schemas have timestamps.
2. Customer has required name/email/password, unique lowercase email, password
   `select: false`, optional phone and customer/agent/admin role enum.
3. Hub has required name/city, required six-digit pincode and operational Boolean.
4. Parcel has unique trackingId, customer/hub references, destination, 0.1–30 kg
   weight, service enum, non-negative charge and status enum.
5. The compound index `{ customerId: 1, createdAt: -1 }` supports own-parcel lookup.
6. Booking inserts a document; MyParcels filters JWT customer ID, sorts newest first
   and uses `.populate('originHubId', 'name city')`.
7. Cancel/status updates also match the checked current status, preventing stale overwrites.
8. Allowed order: booked → in-transit → out-for-delivery → delivered.
   Backward/skipped moves and advancing cancelled/delivered parcels fail.
9. Only booked parcels can be cancelled by their owner. No delete endpoint is requested;
   cancellation keeps the document. Database errors are mapped to safe JSON messages.

## 12. Expected output and performance evidence

1. Login/registration form, booking form and MyParcels are distinct pages.
2. Cards display all six values, coloured status pills and conditional EXPRESS/Cancel.
3. MyParcels shows loading; failure text is exactly
   `Unable to load your parcels. Please try again.` A 401 logs out and redirects.
4. A 2 kg express booking costs ₹135 and returns a server-generated tracking ID.
5. The terminal logs requests and NOTIFY start/done with timestamps.

### Task 2: actual production builds

| Build | Main JS kB | Main gzip kB | AgentPanel chunk |
|---|---:|---:|---|
| Before lazy loading | 278.56 | 87.73 | None |
| After lazy loading | 276.60 | 87.59 | 3.36 kB; gzip 1.33 kB |

Measured on this machine using `npm.cmd run build`; see `evidence/build-before.txt`
and `evidence/build-after.txt`. With the working Agent Panel split into its own
chunk, the main JavaScript bundle is 1.96 kB smaller. The agent tools download
when an agent opens that route.

For Network evidence, use the production preview. Open DevTools Network, disable
cache and select Slow 3G. Initially load `/`: there should be no AgentPanel chunk.
Log in as agent: navigation to `/agent` should request it. Capture the Network tab.
Do not use Vite development module requests as production bundle evidence.

### Task 5: required Postman cache measurements

| Trial | MISS ms | HIT ms |
|---|---:|---:|
| 1 | Pending | Pending |
| 2 | Pending | Pending |
| 3 | Pending | Pending |
| Average | Pending | Pending |

In Postman: PATCH a hub as agent, GET hubs (MISS), GET hubs again (HIT), then
PATCH the same hub to restore it. Repeat three times. Average = sum / 3.
Interpret the real averages: HIT avoids MongoDB, although network variation can
hide the gain in small samples. Values remain pending until actually measured.
Node fetch measurements from `measure.js` are supplementary, not Postman evidence.

The completed live run passed **38 API checks** against Atlas. Supplementary Node
fetch timings (response body included), captured on 08 December 2026:

| Trial | MISS ms | HIT ms |
|---|---:|---:|
| 1 | 148.09 | 7.09 |
| 2 | 275.94 | 3.06 |
| 3 | 360.88 | 15.05 |
| Average | 261.64 | 8.40 |

The measured HIT average was about 97% lower because it avoided the database query.
This is a small local HTTP sample, not a production benchmark. Raw results are in
`evidence/api-measurements.json`; full status and notification logs are in
`evidence/api-integration.txt`. In that log, the first booking returned 201 in
283.38 ms before its NOTIFY done line approximately two seconds later.

Demonstration credentials are saved locally in `tmp/demo-login.txt` (ignored by Git).
The generated customer has delivered, cancelled and booked parcels ready to show.

The follow-up PDF audit also passed **25 additional live checks**, covering
customer isolation, sorting, persisted indexes/timestamps, validation responses,
weight boundaries, cancellation and cache contents. Run `node audit.js` from
`backend` to repeat these checks (it creates audit records and restores the hub
it briefly toggles). Read `evidence/PDF-TASK-AUDIT.txt` for the complete task audit;
the JSON results are in `evidence/task-audit.json`. Required Postman measurements
and screenshots remain incomplete and are not replaced by these checks.

### Task 5: scaling analysis

Three instances have separate caches; invalidating one leaves others stale.
Replace node-cache with shared Redis and invalidate the shared key on updates.
In-process events are lost on crashes and are not durably retried across instances.
Replace them with a durable queue such as RabbitMQ or BullMQ/Redis and separate workers.
Keep API instances stateless, sharing the database, cache, queue and JWT secret.

## 13. Practical demonstration

1. Show folders, env examples and intermediate Git commits.
2. Start backend then frontend; register and log in as customer.
3. Book 2 kg express; explain ₹135 and show the returned tracking ID.
4. Show cards/filter; confirm filtering makes no new API call.
5. Cancel a booked card without a page reload.
6. In Postman show booking 201, duplicate-email 409, missing-token 401,
   wrong-role 403 and skipped-status 400.
7. Log in as directly promoted agent. In Agent Panel paste a tracking ID, advance
   one step and reject a backward move. Toggle a hub and restore it afterward.
8. Show MISS/HIT, toggle a hub, show next MISS; record three timing pairs.
9. Show POST response log before NOTIFY done approximately two seconds later.
10. Show a saved Parcel in Atlas/Compass, including charge and references.
11. Show separate build chunk and Slow 3G Network evidence.
12. Put real screenshots in `24ce061_SetA_Report.pdf`. Submit public GitHub URL,
    final commit SHA and PDF using faculty's Google Form before the deadline.

## 14. Viva preparation

**Spoken introduction:** My project is SwiftParcel, a courier booking and tracking
system. I used React for the pages and Express for the API. MongoDB stores customers,
hubs and parcels. JWT protects requests and bcrypt protects stored passwords.
Hub caching and background notifications demonstrate the performance requirements.

1. **Component?** A reusable UI part such as ParcelCard.
2. **Props?** Values/callbacks passed from parent to child.
3. **State?** Data React remembers; changing it updates the UI.
4. **Why Context?** Shares login data without passing it through every component.
5. **Controlled input?** Its value comes from state and onChange updates that state.
6. **Why derive charge?** It depends on weight/service; separate state could become inconsistent.
7. **useEffect?** Runs side effects such as fetching parcels when the page opens.
8. **JWT?** A signed token with ID/role, expiring after one hour here.
9. **bcrypt?** A salted one-way hash protects stored passwords.
10. **Authentication versus authorization?** Check identity versus check permission.
11. **Why server-calculated charge?** Users can alter frontend values and requests.
12. **populate?** Replaces a referenced ID with selected related-document fields.
13. **Compound index?** Helps find one customer's parcels newest first.
14. **Why no SMS blocking?** setTimeout schedules completion later; EventEmitter itself is synchronous.
15. **Why Redis/queue at scale?** Shared caching and durable, retryable background work.

Most important: JWT versus role checks, derived/server charge, cache invalidation,
event-loop delay, index/populate and how the agent route downloads a separate bundle.

## 15. Requirements verification

| Requirement | Where | Test | Status |
|---|---|---|---|
| React/Vite, named pages and components | frontend/src | Build and visit routes | Build passed |
| Six card props, badges, EXPRESS and Cancel callback | ParcelCard.jsx | Book and cancel | Implemented; browser screenshot to be captured by user |
| Context, routing, Link and protections | AuthContext, App, components | Logged-out /book; customer /agent | Implemented |
| Controlled form and derived charge | BookParcelPage | 2 kg express = ₹135 | Implemented |
| API fetch, loading/error/401, local filter, cancel replacement | MyParcelsPage | Disconnect API; inspect Network | Live endpoints verified; browser capture pending |
| Lazy + Suspense, table and separate chunk | App; build logs | Production build/Network | Build verified; screenshot pending |
| Eight endpoints, bcrypt and JWT 1h | routes/api.js | Postman cases | 38 live API checks passed; Postman screenshots pending |
| Separate middleware and safe errors | middleware | node check.js | Database-free checks passed |
| Richardson level | section 10 | Explain level 2 | Complete |
| Exact collections, schema rules, timestamps/index | models | check.js; Atlas | Schema/index checks passed |
| Seed 3 hubs including closed one | seed.js | npm run seed | Seeded successfully in Atlas |
| Hub check, server charge, unique tracking ID, 201 | POST parcels | Closed hub; tampered charge | Live checks passed |
| Owner/booked cancel; forward-only status | PATCH endpoints | Wrong owner/skipped move | Live checks passed, including delivered terminal state |
| Own parcels sorted/populated | GET parcels/my | Inspect origin fields | Own-customer query/populate verified |
| Cache TTL 60, HIT/MISS/invalidation | routes/api.js | GET twice; toggle; GET | HIT/MISS/invalidation verified; Postman timings pending |
| Shared custom emitter, safe separate 2s listener | events/listeners | POST/NOTIFY logs | Real booking/log order verified; screenshot pending |
| 3 MISS/HIT Postman times and averages | section 12 | Three measured pairs | Pending real measurements |
| Scaling analysis | section 12 | Explain shared cache/queue | Complete |
| Env examples and private secrets | .env.example files, .gitignore | git check-ignore backend/.env | Verified ignored; Atlas connection successful |
| Intermediate commits throughout development | git log | Inspect stage commits | Recorded as work progressed |
| Public correctly named repo | GitHub repo | Check name/visibility | Verified public and renamed to required format |
| Named PDF with all required screenshots | report checklist | Review against paper | Pending real screenshots |
| Repo URL, final SHA and faculty Form | Git and faculty Form | Submit before deadline | User submission required |

Public repository: https://github.com/1205Shreya/itue301-exam-24ce061-c1 .
The extra hyphens were corrected to match the paper's naming format.
No Docker, AI API or GitHub Actions requirement appears in Set A, so none was added.

The current PDF is clearly marked as a draft. Save genuine screenshots using the
filenames in `evidence/REPORT-CHECKLIST.txt` / `prepare_report.py`, then rebuild it
with a Python installation containing reportlab:

```powershell
python -m pip install reportlab
python evidence/prepare_report.py
```

Run these from the project root. The first installs the PDF library; the second
creates the named report and a clean Postman collection. Review every PDF page
before submission. A report with pending evidence is not a completed submission.
