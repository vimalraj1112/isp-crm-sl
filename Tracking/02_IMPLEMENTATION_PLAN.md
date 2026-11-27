# Implementation Plan — End-to-End Synced Workflow

## 1. Why a rebuild was needed (audit of previous build, 2026-11-04)

| Problem found | Effect for the client |
| :--- | :--- |
| Frontend used only Redux mock data; never called the API | Nothing typed in the UI was saved; refresh = data lost |
| Backend used separate in-memory arrays per module | Feasibility, Quote, Site, Invoice, Payment were not linked |
| No login, no Platform Admin, no tenant, no users / roles | No "who did what"; RBAC from the blueprint missing |
| Bid Win auto-invented a PO with a random number | The real "PO Received" step from the sketch was skipped |
| OTC invoice hard-coded at ₹25,000; no 1st / 2nd cycle generation | Billing tracker from the sketch not covered |
| Waterfall was a fixed 50/30/20 split | "Vendor → Loan → Salary for next 3 months" priority not real |
| No document upload (PO copy, AT sign-off, stamped bill) | Basic proof requirements from `Docs/` skipped |
| Surveyors (Muthu / Fiberwa / Amit-Shanker) were hard-coded strings | Cannot add / change people |

## 2. Target workflow (who does what, in order)

Updated 2026-11-04 after the client's correction:
- RailTel is a **client**. It sends multi-site orders on WhatsApp or email.
- Muthu, Fiberwa and Amit-Shanker are **our field engineers**. They paste those orders in and own each site through to delivery.

```
PLATFORM ADMIN ──► creates ISP Company (tenant) + its Company Admin
   │
COMPANY ADMIN ───► adds Users (roles) · Clients (RailTel, banks…) · ISPs / Vendors · Settings (GST, A/B/C %, salary burn, loan EMI)
   │
⓪ CLIENT ORDER   RailTel / any client sends an order on WhatsApp or email
   Field engineer (Muthu / Fiberwa / Amit-Shanker) ─► Paste client order ─► "Read message" finds each site
   (name, client's site ID, maps link / lat-long, pincode, bandwidth, site contact) ─► one order, N site requests,
   all owned by that engineer (managers may assign others). More sites can be added to the order later.
   │
① FEASIBILITY    Owner engineer records ISP options (feasible? OTC/MRC per ISP)
   ─► Price ─► Finalized price (Commercial) ─► FEASIBILITY COMPLETE ─► (STOP if not feasible)
   │  auto
② COMMERCIAL     Quote-1 / Quote-2 / Quote-3 (pre-filled from feasible ISPs) ─► Send ─► BID WIN / LOST
   Bid Win ─► Finalized quote value ─► Budget: A % Vendor · B % own share (UDIN = the ISP company itself) · C % Site implementation
   │  auto (site created AWAITING_PO, owner = the same field engineer, client site ID + order carried over)
③ IMPLEMENTATION Client PO Received (Ops / Admin; one PO may cover several sites of the client, PO copy)
   ─► Owner engineer: ISP Work Start (WO no., SLA days)
   ─► Pending with RailTel (client) / ISP / own company (internal) / Customer at site / ROW (raise ⇄ resolve, history, SLA clock)
   ─► Details of Site Live (WAN IP, gateway, latency, circuit ID, AT sign-off + document)
   (Ops can hand a site to another engineer; team workload per engineer)
   │  auto
④ BILLING        OTC invoice to the client (on live) + 1st cycle (auto) ─► 2nd cycle … (scheduler / "Run billing")
   each bill: amount value · submission date · mode · AWB · acknowledged by · proof ─► due date computed
   client's site ID and PO printed on the bill
   │
⑤ PAYMENT        Sitewise amount received (UTR, TDS) ─► automatic priority waterfall:
   P1 Vendor / Site payment (outstanding vendor cost of that site)
   P2 Loan payment (monthly EMI not yet covered)
   P3 Salary reserve (top up to N=3 months of payroll)
   ─► Payouts recorded (vendor, loan, salary) with reference ─► Treasury balances & runway
```
Every step writes to the **activity log**. Three views prove the "sync start to end":
- the **order tracker**: every site of a client order with its stage;
- the **client view**: all orders and sites of RailTel, billed / received / outstanding;
- **Site 360**: order → feasibility → quote → site → invoices → receipts → payouts for one link.

### Change set for the client correction (2026-11-04)
- **Database (`002_clients_orders_field_team.sql`):**
  - client type, `client_orders` table;
  - client site ID and site contact on requests and sites;
  - role `FIELD_SURVEYOR` → `FIELD_ENGINEER`, with existing users migrated;
  - blocker party `CLIENT` (old "RailTel / authority" items moved to it);
  - documents can attach to an order.
- **API:**
  - `/orders` (parse, create, add sites, tracker) and `/clients` (list with stage counts, client view);
  - `/sites/po-bulk`, `/sites/:id/owner`, `/admin/team/workload`;
  - owner checks for field engineers;
  - client filter on feasibility, sites and invoices;
  - search by client site ID and order ref.
- **App:**
  - new **Clients & Orders** page (paste order, order tracker, client view, add / edit client);
  - Feasibility gets "Paste client order", owner and site-ID columns;
  - Implementation gets owner-based actions, "One PO for several sites", hand-over, and Pending with *client name*;
  - Dashboard gets **My work**; Team gets the workload table;
  - Masters becomes "ISPs & Vendors";
  - Site 360 shows the order and owner; the invoice prints the client site ID and PO.
- **Demo seed:** RailTel added as a client; the RailTel ISP entry is deactivated (not deleted) in existing demo data; BSNL added as an ISP.

## 3. Technology decisions

| Layer | Choice | Reason |
| :--- | :--- | :--- |
| DB | PostgreSQL 18 (local service) with SQL migrations | Matches `Docs/`; real FKs keep modules linked |
| API | Express + `pg` + Joi + JWT (`jsonwebtoken`, `bcryptjs`) + `multer` (documents) | Same stack family as EduTechLab |
| Web | Existing React 19 / Vite / Tailwind design system, now on TanStack Query + axios | Keep the look, replace the mock data |
| Tests | `node:test` end-to-end script driving the real API (`Web/backend/tests/e2e.workflow.test.js`) | Proves the whole chain on every run |

## 4. Phases

| # | Phase | Output |
| :- | :--- | :--- |
| P0 | Tracking folder, requirement matrix, plan | this folder |
| P1 | DB schema + migrations + bootstrap Platform Admin | `Web/backend/src/database` |
| P2 | Auth, RBAC, tenant isolation, Platform module, Company Admin masters | `/auth`, `/platform`, `/admin` APIs |
| P3 | Workflow APIs ①–⑤ with automatic hand-offs + documents + activity log + Site 360 + dashboard | module APIs |
| P4 | Frontend: login, platform console, masters, 5 workflow screens, Site 360, dashboard | `Web/frontend` |
| P5 | Automated E2E test (platform admin → payout), build checks, UAT script, results | `Tracking/05_TEST_RESULTS.md` |


## 5. Stack compliance and validation (2026-11-04, client request)

**Client asked:** "Add hints to the input fields and check validations on the frontend and backend. I hope you are following the tech stack."

**Audit of the stack:**

| Area | Required | Before | Action |
| :--- | :--- | :--- | :--- |
| Forms | Formik + Yup | plain React state, browser checks only | All forms moved to Formik + Yup; every field gets a hint and shows its own error |
| Validation | Joi (API) + Yup (app) | Joi only; weak rules for GSTIN, phone, IP, URL, names, password | One shared rule set on each side, with the same patterns and messages; a parity test proves they agree; IDs in URLs checked |
| ORM | Sequelize | raw `pg` SQL | Sequelize connection, models for every table, migrations run through Umzug; simple CRUD uses models; complex reports stay as parameterised `sequelize.query` |
| API docs | Swagger UI | none | OpenAPI generated from the Joi schemas, served at `/api/docs` |
| Infrastructure | Docker + Compose + Nginx | none | Dockerfiles, `docker-compose.yml` (Postgres, API, Nginx serving the app and proxying `/api` and `/socket.io`) |
| Real-time | Socket.io (optional) | installed, unused | Each company has its own room; every change tells the open screens to refresh |
| Logging | Winston + Morgan | already in place | Kept; request logs go through Winston |

**Order of work:** validation rules → Formik forms with hints → Sequelize → Swagger → Docker / Nginx → Socket.io → tests (E2E, parity, browser) → tracking docs.
