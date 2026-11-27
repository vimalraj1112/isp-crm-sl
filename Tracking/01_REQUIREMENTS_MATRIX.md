# Requirements Matrix

Source A = handwritten sketch (`WhatsApp Image 2026-10-16 at 6.33.32 PM.jpeg`).
Source B = basic requirements already written in `Docs/ISP_FLOW_SYSTEM_BLUEPRINT.md` that the previous build skipped.
Source C = clarifications from the business owner on 2026-11-04:
- **RailTel is a client.** It places orders for links at many sites. Other clients work the same way.
- **Orders arrive on WhatsApp or email.** Muthu, Fiberwa and Amit-Shanker enter them into the tool (since 2026-11-04 night: a regular form, see R7.2).
- **The field team is ours.** Muthu, Fiberwa and Amit-Shanker take each site from feasibility to delivery.

Test IDs refer to:
- the automated API steps (`E2E-nn`) in `Web/backend/tests/e2e.workflow.test.js`;
- the browser walk-through (`automation/uat.browser.js`);
- the manual UAT steps (`UAT-nn`) in `04_UAT_TEST_SCRIPT.md`.

**Status on 2026-11-05 (after reconnect, price changes, credit notes, ISP bills and link faults):** 90 requirements.
- ✅ 88 done and tested.
- 🟡 2 built, waiting for a check that cannot be done on this machine:
  - R0.9 (password reset / deactivate) needs manual UAT;
  - S6 (Docker / Compose / Nginx) needs a machine with Docker.
- ⬜ 0 not started.

## 0. Platform, users & access (Source B — "workflow from platform admin")

| ID | Requirement | Status | Proof |
| :- | :--- | :-: | :--- |
| R0.1 | Platform Admin account bootstrapped; can log in | ✅ | E2E-01, UAT-01 |
| R0.2 | Platform Admin creates ISP company (tenant) + its Company Admin login | ✅ | E2E-02, UAT-02 |
| R0.3 | Platform Admin can suspend / re-activate a company; suspended company cannot log in | ✅ | E2E-03, UAT-03 |
| R0.4 | Company Admin adds users with roles (Commercial, **Field Engineer**, Operations, Billing, Finance) | ✅ | E2E-04, UAT-04 |
| R0.5 | Role-based access — each role only sees / does what the blueprint RBAC table allows | ✅ | E2E-05, UAT-05 |
| R0.6 | Data of one company is never visible to another company (tenant isolation) | ✅ | E2E-06 |
| R0.7 | Masters: **Clients** (type, GSTIN, credit days, billing frequency) and **ISPs / Vendors** (ISPs, contractors, other vendors) | ✅ | E2E-04, UAT-04 |
| R0.8 | Settings: GST %, default A/B/C budget %, monthly salary burn, reserve months (3), loan EMI, labels | ✅ | E2E-04, UAT-04 |
| R0.9 | Users can change their password; admin can reset / deactivate users | 🟡 | UAT-05 |
| R0.11 | Wording is **generic** for any ISP company. No staff names, client names or company-specific terms appear in screens, hints, placeholders, the setup checklist or defaults. The company itself is shown by its own name (budget B %, "Pending with … (internal)"). *(Client request, 2026-11-04.)* | ✅ | Code search; browser run (setup checklist screenshot 02) |
| R0.12 | **ISP / vendor address**: address, city, state, pincode, Google Maps link and latitude / longitude, all optional. The map location is read from the link if not typed. Shown as a Location column; field engineers can see it. Stored ready for the future nearby-ISP check (G12). *(Client request, 2026-11-04.)* | ✅ | E2E-30, browser step 2 (screenshot 03-vendor-address) |
| R0.13 | **Optional notes** on ISPs / vendors and on clients, shown on the client page | ✅ | E2E-30, browser validation step (11/11 inputs with hints) |
| R0.14 | **New client order uses the single-site form** (client, one site, field engineer; optional order details folded under "More order details"). More locations are added one at a time from the order. The separate "Single site" button in Feasibility is removed, so every request belongs to an order. *(Client request, 2026-11-04: the multi-row form was overwhelming.)* | ✅ | E2E-31, browser step "New client order = the single-site form" (screenshot 06-order-form) |
| R0.15 | **Order drawer layout:** Documents come before "Add more sites to this order", and the add-site form stays closed until **Add a site to this order** is clicked | ✅ | Browser step "Order drawer sections: Documents → Add more sites; site forms open before clicking: 0" (screenshots 07, 08) |
| R0.16 | **Edit and delete a logged order.** Edit: client (locked once a site has a quote; the sites follow the client), channel, dates, ref, contact, notes, owner. Delete: only while no site has a quote; removes its site requests and documents; logged. Owner or manager only | ✅ | E2E-31, browser steps "Order edited" and "Order logged by mistake deleted" |
| R0.17 | **Primary / secondary link.** Each site says whether it is the primary link (default) or a secondary (backup) link. Shown as a "Secondary" tag in every list and on the site, and on the bill. *(Client request, 2026-11-04.)* | ✅ | E2E-32; browser steps "Mysuru logged as a secondary link" (screenshots 08, 11) |
| R0.18 | **Static IP with its own price.** Each site can ask for static IPs (1 IP or a /30–/26 block). The ISP's and the client's static IP charge per month are entered at survey and final price, carried to Quote-1/2/3, Bid Win and the site, included in margins and the quote value, and billed each cycle as a separate line. The IP block allotted is recorded at go-live (required for such sites). | ✅ | E2E-32; browser step "Mysuru survey … static IP charge asked per ISP" (screenshot 11) |
| R0.19 | **Feasibility panel layout:** Documents sit right after the request details; a recorded survey is shown read-only (the ISP list) and the survey form opens only with **Edit survey** (with "Close without saving"; it closes again after saving). *(Client request, 2026-11-04.)* | ✅ | Browser step "Feasibility drawer: survey form open after saving: 0; Documents right after the request details" (screenshot 09) |
| R0.20 | **Document upload closed by default in every panel** (order, feasibility, quote, site, bill): the list of documents shows with an **Upload document** button; the type picker and file chooser open on click, with Cancel, and close after a successful upload. *(Client request, 2026-11-04.)* | ✅ | Browser step "Documents: upload box open before clicking: 0"; PO copy still uploads |
| R0.21 | **Quick actions on one line:** the field and its button share one row (stacked on phones) for re-assign field engineer, stop, hand over site, raise / resolve a pending item, bid lost and cancel bill. *(Client request, 2026-11-04.)* | ✅ | Browser step "Re-assign field engineer: dropdown and Assign button on one line: yes" (screenshots 12, 16) |
| R0.22 | **Add a new ISP while recording a survey:** "New ISP (not in the list)" opens the **same full form as ISPs & Vendors** (name, GSTIN, contact, payment terms, bank, address, city, state, pincode, map link / coordinates, notes; only the name is required; type fixed to ISP). The ISP is saved to ISPs & Vendors and picked in the survey row. Field engineers may add ISPs this way, but not other vendor types, and cannot edit vendors. The same name twice (any case or spacing) is refused. Escape closes only that form. *(Client request, 2026-11-04.)* | ✅ | E2E-33; browser steps "New ISP added from the survey and picked in the row: ACT Fibernet" and "Escape … keeps the survey open" (screenshot 10) |
| R0.23 | **Delete a vendor only if nothing uses it.** ISPs & Vendors has a **Used in** column (surveys, quotes, sites, payouts: every link to a vendor). The delete button works only when it says *Not used yet*; otherwise it is greyed out and the API refuses with what uses it, and the vendor can be marked inactive instead. The check and the removal are one locked transaction, and the removal is logged. Admin (masters) only. *(Client request, 2026-11-04.)* | ✅ | E2E-34; browser steps "Vendor added by mistake … deleted" and "Reliance Jio delete button disabled" (screenshot 23) |
| R0.24 | **The bill names the link by the medium ordered.** The site keeps its medium (Fiber, Broadband, Leased line, RF / Microwave, 4G / 5G): the winning ISP's surveyed medium, else the one chosen on the order. The printed invoice says e.g. "Broadband internet service 100 Mbps", no longer always "Internet leased line service". The bill and the site panel show the medium. Existing sites were filled in from their order. *(Client report, 2026-11-05: "ordered Fiber / Broadband, the invoice says Leased Line".)* | ✅ | E2E-17 (Fiber), E2E-32 (Broadband); browser step "Printed GST invoice … Broadband internet service 100 Mbps, no leased line" (screenshot 19) |
| R0.25 | **The first bill carries OTC + 1st cycle together.** On go-live one invoice is created: OTC + 1st cycle MRC (+ static IP) + GST, labelled *Cycle 1 + OTC*. The printout lists the OTC, the link service and the static IP as separate lines. Later cycles are MRC only. Sites billed before this change keep their separate OTC bill and their cycle 1 never repeats the OTC. **Cancel & re-issue** on such an old OTC bill merges it with an unpaid cycle 1 into one first bill. *(Client request, 2026-11-05.)* | ✅ | E2E-17, E2E-32, E2E-35; browser steps "First bill = OTC … + 1st month MRC … in ONE invoice" (screenshots 18, 19) |
| R0.26 | **Live Sites: all running links in one place** (menu: Overview → Live Sites). Site, client, ISP, medium, bandwidth, circuit / IPs, live date, contract end and days left; for the office the monthly price, ISP cost, margin, next bill and outstanding. Tiles add up live links, monthly billing / ISP cost and contracts ending. Filters: client, ISP, medium, text; tabs Live / Contract ending (60 days) / Disconnected; export to CSV. Click a site to open it, an ISP to open its view. *(Client request, 2026-11-05: "I can't see all live sites together in one place".)* | ✅ | E2E-36; browser steps "Live Sites row …", "Live Sites → click the ISP" (screenshot 29) |
| R0.27 | **ISP view: which sites each ISP has.** Clicking an ISP / vendor shows its live, in-delivery and disconnected sites, the surveys it was part of (feasible or not, with its prices), the monthly cost of its live links, accrued / paid / what we owe it, payments made, and its contact and bank details. The vendor list has a "Live links" column. *(Client request, 2026-11-05: "I can't open an ISP and see which ISP has which sites".)* | ✅ | E2E-38; browser step "ISP view (Reliance Jio) …" (screenshot 24) |
| R0.28 | **Disconnect a live site.** Operations / Admin enter the date (not future, not before live) and the reason. Every cycle that started on or before that date is billed **in full (no pro-rata — client decision 2026-11-05)**; a whole period billed in advance that starts after it gets an automatic **credit note** (link part); then billing and the ISP cost stop and the scheduler skips the site. Open faults are closed. The site shows as Disconnected with date, reason and who. *(Gap found in the 2026-11-05 review.)* | ✅ | E2E-37, E2E-39; browser step "Site disconnected → … billing stopped" (screenshots 32, 33) |
| R0.29 | **Contract end and renewal.** Contract end = live date + contract months. The dashboard warns 60 days before and after it ends. **Renew contract** extends it by N months, optionally with the renewal PO. *(Gap found in the 2026-11-05 review.)* | ✅ | E2E-36; browser step "Contract renewed → Contract extended to …" |
| R0.30 | **Field engineers see no prices on sites.** The site list, site detail and Live Sites API leave out client / ISP prices and the PO value for roles without commercial access (they were sent before, though not shown). The ISP view leaves out prices and payables the same way. *(Gap found in the 2026-11-05 review.)* | ✅ | E2E-36, E2E-38; browser step "Field engineer Live Sites shows no amounts: yes" |
| R0.31 | **Bills raised in advance can be submitted** ("Next cycle" bills are dated the day they are raised). *(Client report, 2026-11-05.)* | ✅ | E2E-23 |
| R0.32 | **Reconnect a disconnected link.** Date (not before the disconnection), reason, optional reconnection charge (client and ISP), optional new contract term, optional new circuit. Billing restarts from the reconnection date, or the day after the last period already billed if later — no day is billed twice and the off days are not billed; cycle numbers continue; the first bill carries the reconnection charge. *(Client request, 2026-11-05.)* | ✅ | E2E-39, E2E-43; browser step "Site reconnected → billing restarts from 05 Dec 2026 (the day after the period already billed)" (screenshot 35) |
| R0.33 | **Bandwidth / price change on a live link** from the next unbilled cycle (or later); bills already raised keep the old price, also when re-issued; each bill prints the bandwidth of its period; history kept; Commercial / Admin only. *(Gap G14, fixed 2026-11-05.)* | ✅ | E2E-40; browser step "Bandwidth / price change → Change saved" (screenshot 31) |
| R0.34 | **Credit notes (no pro-rata).** Credit notes against a bill (manual, or automatic for a whole advance period after a disconnection): own number, GST at the bill rate, print, optional ISP cost reduction; outstanding = total − received − TDS − credits everywhere; a fully covered bill is settled; a paid bill shows "excess received"; a credited bill cannot be cancelled. **No pro-rata** (client decision 2026-11-05). *(Gap G15, fixed 2026-11-05.)* | ✅ | E2E-39, E2E-41, E2E-43; browser step "Credit note issued by hand … excess received shown" (screenshot 34) |
| R0.35 | **The ISP's own bills** recorded in its view (bill no., date, period, amount, GST, optional site); checked against the expected cost (the ISP cost on our bills of its sites in that period) → Matches / Over / Under; due date by payment terms; duplicates refused; dashboard alert on a mismatch; Billing / Finance only. *(Gap G16, fixed 2026-11-05.)* | ✅ | E2E-42; browser step "ISP bill recorded in the ISP view" |
| R0.36 | **Link faults with the ISP:** log down (time, docket, problem) and restored (time, cause); one open fault per site; dashboard "Link down" alert; Live Sites "Down now" tab; downtime per fault, uptime over 30 days vs the SLA %; per ISP: faults in 90 days and average time to restore. Owner engineer or Operations. *(Gap G17, fixed 2026-11-05.)* | ✅ | E2E-41; browser steps "Muthu logged the link down", "Down now lists Yesvantpur", "marked it restored" (screenshot 30) |
| R0.37 | **Amounts hidden from field engineers in activity text** (Activity, dashboard, Site 360) and site prices in Site 360. *(Gap G18, fixed 2026-11-05.)* | ✅ | E2E-42 |
| R0.10 | Platform Admin can **edit an onboarded company**: name, code, GSTIN, state, address, contact, and the Company Admin's name / sign-in email / phone. Duplicate code or email refused; every edit logged. *(Reported missing by the client, 2026-11-04.)* | ✅ | E2E-26, browser step 13, UAT-03 |

## C. Clients & orders (Source C — new on 2026-11-04)

| ID | Requirement | Status | Proof |
| :- | :--- | :-: | :--- |
| R7.1 | RailTel (and any client) is a **client** with type (PSU / Govt, Telecom, BFSI, Enterprise), GSTIN, credit days and billing cycle. It is no longer an ISP. | ✅ | E2E-04, browser run, UAT-04 |
| R7.2 | A field engineer **enters the client's order in a regular form**: received on, client, then the site (name, bandwidth, address, city, pincode, medium, maps link or latitude / longitude, client's site ID, site contact) and, for managers, the field engineer. Client ref, wanted-by date, received date, client contact and notes are under **More order details**. Extra locations are added one at a time from the order. *Changed 2026-11-04 at the client's request: first the paste-and-read message flow was replaced (it did not work well with real messages), then the multi-row form was replaced by the single-site layout (R0.14).* | ✅ | Browser step 4 (screenshots 06–08), E2E-07, E2E-31 |
| R7.3 | One **client order** holds many sites. More sites can be added to the same order later. The original message and screenshot are kept. | ✅ | E2E-07, E2E-24 |
| R7.4 | **Order tracker:** every site of the order shows its stage (feasibility → quote → awaiting PO → delivery → live / stopped), owner, and billed / received | ✅ | E2E-24, browser run, UAT-07 |
| R7.5 | **Client view:** all orders and sites of a client, live MRC, billed / received / outstanding / overdue | ✅ | E2E-24, browser run, UAT-15 |
| R7.6 | The **client's own site ID** and PO are carried to the site and printed on the invoice. Search finds them. | ✅ | E2E-17, E2E-22 |
| R7.7 | **One client PO for several sites** (e.g. one RailTel PO for 2 stations) | ✅ | E2E-14 |
| R7.8 | Muthu / Fiberwa / Amit-Shanker are **Field Engineers** who own a site **from feasibility to delivery**. The engineer who pastes the order owns its sites, and ownership carries over at Bid Win. | ✅ | E2E-07, E2E-13, browser run |
| R7.9 | A field engineer can act only on **their own** sites: survey, work start, pending items, go-live. They cannot finalize price, record POs, or see money. | ✅ | E2E-08, E2E-09, E2E-15, E2E-16, E2E-24 |
| R7.10 | Operations / Admin can **hand a site over** to another engineer. Team workload shows surveys open, sites in delivery, SLA overdue and delivered per engineer. | ✅ | E2E-25, UAT-04 |
| R7.11 | Field engineer **"My work"** dashboard: surveys to do, waiting for PO, start work, in delivery, pending, delivered | ✅ | E2E-25, browser run |

## 1. Feasibility Tracker (Source A, block 1)

| ID | Requirement | Status | Proof |
| :- | :--- | :-: | :--- |
| R1.1 | "Users → Company / user": every request belongs to a **client** and records who logged it | ✅ | E2E-07 |
| R1.2 | Input from WhatsApp / email orders: entered in the order form (single site or multi-site order); the original message can be attached as a document | ✅ | E2E-07, E2E-08, UAT-06 |
| R1.3 | Input from **Location maps** (Google Maps link or lat,long auto-parsed to coordinates) | ✅ | E2E-07, E2E-11, UAT-06 |
| R1.4 | Owned by our field team (Muthu / Fiberwa / Amit-Shanker → Field Engineer users, not hard-coded) | ✅ | E2E-07, E2E-08 |
| R1.5 | Field engineer records **Feasible ISPs** (per ISP: feasible yes/no, medium, distance, OTC, MRC) | ✅ | E2E-09 |
| R1.6 | **Price** → **Finalized price** (selected ISP + client OTC/MRC) | ✅ | E2E-10 |
| R1.7 | **Feasibility Complete** → hands over automatically to Commercial | ✅ | E2E-10 |
| R1.8 | **STOP** — Not feasible / cancelled requests are closed with a reason and cannot move ahead | ✅ | E2E-11 |

## 2. Commercial Pricing / Quote + Budgeting (Source A, block 3)

| ID | Requirement | Status | Proof |
| :- | :--- | :-: | :--- |
| R2.1 | **Quote-1, Quote-2, Quote-3** side by side (vendor cost, client price, SLA, margin) — pre-filled from feasibility | ✅ | E2E-12 |
| R2.2 | Send to client; **Bid Win** / Lost (with reason) | ✅ | E2E-13 |
| R2.3 | **Finalized quote value** locked on Bid Win | ✅ | E2E-13 |
| R2.4 | Budgeting: **A % → Vendor**, **B % → the company's own share** ("UDIN" in the sketch = the ISP company itself, e.g. Udhith; confirmed 2026-11-04), shown as "B → *company* share", **C % → Site implementation**, must total 100 %, amounts shown | ✅ | E2E-13 |
| R2.5 | Bid Win automatically creates the Implementation site (awaiting PO), owned by the field engineer | ✅ | E2E-13 |

## 3. Implementation Tracker (Source A, block 2)

| ID | Requirement | Status | Proof |
| :- | :--- | :-: | :--- |
| R3.1 | **PO received** — PO no., date, value + PO copy upload (single site or one PO for many) | ✅ | E2E-14 |
| R3.2 | **ISP work start** — work order no., start date, SLA days, target live date | ✅ | E2E-15 |
| R3.3 | **Pending with Vendor / UDIN / Customer / RailTel**. "UDIN" = the ISP company itself: shown as "Pending with *company* (internal)". "RailTel" means *the client*, shown by name (e.g. "Pending with RailTel (client)"). Customer = the customer at the site. ROW / authority is kept as an extra option. Raise, resolve, full history, days pending. | ✅ | E2E-16, browser run |
| R3.4 | Cannot go live while a blocker is open | ✅ | E2E-16 |
| R3.5 | **Details of site live** — circuit ID, WAN IP, gateway, DNS, latency, AT sign-off date + document | ✅ | E2E-17 |
| R3.6 | SLA clock — days elapsed vs committed, overdue flag on dashboard | ✅ | E2E-15, E2E-21 |

## 4. Billing Tracker (Source A, block 4)

| ID | Requirement | Status | Proof |
| :- | :--- | :-: | :--- |
| R4.1 | **Site OTC** billed to the client automatically on the site-live date (OTC from finalized quote + GST). Since 2026-11-05 it is part of the first bill (R0.25). | ✅ | E2E-17 |
| R4.2 | **1st cycle** created automatically with live; **2nd cycle** and later created by the billing scheduler / "Run billing" | ✅ | E2E-18 |
| R4.3 | For each bill: **amount value**, **date of submission**, submission mode, AWB / acknowledged by, proof upload | ✅ | E2E-19 |
| R4.4 | **Bill submission & tracking** — pending-submission list, due date computed from submission date + credit days, overdue flag | ✅ | E2E-19, E2E-21 |
| R4.5 | Printable GST invoice (GSTIN, SAC 998422, CGST/SGST, client's site ID and PO) | ✅ | Browser walk-through opens the printed invoice and checks its lines (screenshot 19-invoice-print-first-bill); UAT-13 |

## 5. Payment to Vendor (Source A, block 5)

| ID | Requirement | Status | Proof |
| :- | :--- | :-: | :--- |
| R5.1 | **Sitewise amount received** against invoice — UTR, TDS, date; partial payments supported | ✅ | E2E-20 |
| R5.2 | Automatic priority split: **Vendor / Site payment** first | ✅ | E2E-20 |
| R5.3 | then **Loan payment** (monthly EMI) | ✅ | E2E-20 |
| R5.4 | then **Salary payment — next 3 months** reserve | ✅ | E2E-20 |
| R5.5 | Record actual payouts (vendor / loan / salary) with reference; balances reduce | ✅ | E2E-20 |
| R5.6 | Treasury view: vendor payable per site, loan pool, salary reserve, runway in months | ✅ | E2E-21 |

## 6. Cross-cutting (Source B)

| ID | Requirement | Status | Proof |
| :- | :--- | :-: | :--- |
| R6.1 | All data persisted in PostgreSQL; survives refresh / restart | ✅ | E2E (whole run) |
| R6.2 | Site 360 — one screen with the whole chain for a link, starting from the client order | ✅ | E2E-22, UAT-14 |
| R6.3 | Activity log — who did what, when | ✅ | E2E-16, E2E-22 |
| R6.4 | Dashboard — pipeline count per stage + alerts (SLA overdue, bills not submitted, payment overdue, open blockers by name) | ✅ | E2E-16, E2E-21 |
| R6.5 | Input validation with clear messages; wrong-order actions rejected (e.g. live before PO) | ✅ | E2E-23 |
| R6.6 | Documents: upload / list / download per record (including the client order) | ✅ | E2E-07, E2E-14, E2E-17 |
| R6.7 | Global search across codes, sites, client site IDs, order refs, POs, invoices | ✅ | E2E-22, browser run, UAT-16 |

## D. Tech stack & quality (client request, 2026-11-04: "add hints to the input fields, check validations frontend and backend, follow the tech stack")

| ID | Requirement | Status | Proof |
| :- | :--- | :-: | :--- |
| S1 | **Formik + Yup** on every form (about 25 forms). **A hint on every input field.** Each field shows its own error. Nothing is sent while a field is invalid. API field errors appear under the matching field. | ✅ | Browser step "Validation" (screenshot 37-validation-errors): 4 messages, no request sent, hints on 10/10 inputs. The full walk-through passes on the new forms. ESLint finds no errors. |
| S2 | **Joi (API) and Yup (app) enforce the same rules.** Shared patterns cover email, phone, GSTIN, pincode, password, company code, invoice prefix, IPv4, IPv4/CIDR, URL, names, money, %, whole numbers, and "not in the future". IDs in URLs are checked. Upload type and size are checked on both sides. | ✅ | `tests/validation.parity.test.js` (16 checks). E2E-27 (the API rejects bad input with one message per field). |
| S3 | **PostgreSQL + Sequelize ORM.** Covers the connection, models for all 19 tables with associations, and migrations run by Umzug. Users, clients, vendors, settings, companies, sign-in, documents and the activity log use the models. Workflow and report queries are parameterised SQL through the same Sequelize instance (see `06` D20). | ✅ | All 29 E2E steps pass on Sequelize. The demo seed runs. |
| S4 | **Swagger UI (OpenAPI 3)** at `/api/docs`, generated from the live routes, their Joi schemas and their permissions | ✅ | E2E-28. 79 operations documented, 38 with request bodies. |
| S5 | **Winston + Morgan** logging. Request logs go through Winston: "combined" format in production, "dev" in development. | ✅ | Production-mode start check |
| S6 | **Docker + Docker Compose + Nginx**: Postgres, API and an Nginx container that serves the app and proxies `/api` and `/socket.io` | 🟡 | Files written, the compose YAML parses, and the API runs from a production-only install. **The images were not built: Docker is not installed on this machine.** |
| S7 | **Socket.io live sync.** Each company has its own room. Every recorded change refreshes the open screens of that company only, after the change is committed. | ✅ | E2E-29 (a colleague receives the change; another company does not; a bad token is refused). Browser step "Live sync". |
