# Progress Log

## 2026-11-05 — Workflow demo video

**Client request:** "A proper workflow video from Platform Admin to live site and the monthly cycle. Show all users' roles and logins, use several Chrome windows for the different roles, start fresh, and add a voice-over that explains what is done and why."

**Delivered:**
- **The video:** `Tracking/video/ISP-Flow-workflow-demo.mp4`, 10 min 24 s, 1440×900, voice-over and built-in captions; captions also as `.srt`.
- **Story:**
  - onboarding;
  - company set-up and the team, with a logins card;
  - each of the 7 roles signs in in its own window, then a grid shows all 7 windows at once;
  - order, survey, price, quote, Bid Win, PO, work start, "pending with client", go-live;
  - first bill, printed GST invoice, submission, payment split, ISP payout;
  - the next month: Run billing, submission, payment, ISP bill check (*matches*);
  - Live Sites, Site 360, dashboard.
- **How it was made:** recorded on a fresh database (`isp_flow_demo`), so the dev data was not touched. PO, work and go-live are back-dated to September so the second cycle could be shown the same day; the narration says so.
- **Reproducible:** `Tracking/automation/demo.video.js` (narration, actions, logins; phases tts, record, cards, build). How to run it again: `Tracking/video/README.md`.

**Checked:**
- All values entered in the recording were checked in the demo database: company, settings, client, ISPs, 7 users, order, survey, site, PO, live details, 2 bills, 2 payments, payout, ISP bill (₹18,000 = expected).
- Frames from each part were checked against the narration.


## 2026-11-05 — No pro-rata

**Client decision:** "No pro-rata."

**Changed:**
- A disconnection bills the month (or quarter) running on that date in full. Only a whole period billed in advance after the date is credited.
- The "bill by days used" setting was removed: migrations `011_no_prorata` and `012_drop_prorate_setting`.
- Reconnecting inside a period already billed in full restarts billing the day after that period, so no day is billed twice. Otherwise billing restarts from the reconnection date.
- Fixed while doing this: a second disconnection no longer credits bills from before the reconnection. A cancelled cycle from an earlier connection is re-issued with its own dates.

**Tested:**
- API 59/59 (E2E-37 and E2E-39 rewritten; new E2E-43: reconnect after the paid period).
- Browser walk-through passes: disconnect with no credit note; a credit note issued by hand shows "excess received" on the paid bill; same-day reconnect restarts billing on 05 Dec 2026.
- ESLint shows 0 errors; the build passes.


## 2026-11-05 — Gaps G14–G18 fixed, and reconnect

**Client request:** "Please fix those gaps." "There is no option to reactivate a terminated / disconnected link."

**Changed** (migration `010_live_link_changes`):
- **Reconnect** a disconnected site (`POST /sites/:id/reconnect`): billing restarts from the reconnection date with continuing cycle numbers; optional reconnection charge, new contract term and circuit.
- **Bandwidth / price change** (`POST /sites/:id/revisions`, table `site_revisions`): from the next unbilled cycle; earlier cycles keep their price when re-issued; bills store their bandwidth.
- **Pro-rata and credit notes** (`credit_notes`, `invoices.credit_amount`, setting `prorate_on_disconnect`): last bill by days used, automatic credit notes on disconnection, manual credit notes in Billing with print; outstanding net of credits everywhere; "excess received" on paid bills.
- **ISP bills** (`vendor_bills`, `/admin/vendors/:id/bills`): checked against the expected cost; dashboard alert on mismatch.
- **Link faults** (`site_faults`, `/sites/:id/faults`): down / restored with docket; dashboard "Link down"; Live Sites "Down now"; uptime vs SLA; ISP fault stats.
- **Activity amounts masked** for field engineers (Activity, dashboard, Site 360); site prices hidden in Site 360.
- The billing engine was rewritten around a cycle schedule: billing start, price in force per cycle, part-cycle, reconnection charge.

**Found by the browser run and fixed:** logging a fault compared a UTC date with the India-time live date (refused at 02:30 IST); a paid bill with a credit did not show the excess received.

**Tested:**
- API 58/58 (E2E-37 rewritten; new E2E-39 … E2E-42).
- Browser walk-through passes end to end, covering fault, price change, renew, disconnect with credit note, the credit note on the bill, reconnect and an ISP bill (screenshots 30–35).
- ESLint shows 0 errors; the build passes.


## 2026-11-05 — Live Sites, ISP view, disconnect and contract renewal

**Client request:** "I can't see all live sites together in one place." "I can't open an ISP / vendor and see which ISP has which sites, so I can keep track of each ISP." "Check if anything necessary is missing."

**Review of the tool — gaps found:**
- A live site could never be disconnected: billing ran for ever. **Built:** Disconnect.
- There was no contract end or renewal. **Built:** contract end, alerts and Renew.
- The sites API sent client / ISP prices to field engineers (not shown, but readable). **Fixed.**
- Not built, listed as G14–G18 in 06: price / bandwidth change on a live link (recommended next), pro-rata and credit notes, ISP's own bills, link faults, amounts inside activity text.

**Changed:**
- **Live Sites** page (Overview menu; `GET /sites/register`): every live and disconnected link with ISP, medium, circuit, contract end, monthly price / ISP cost / margin, next bill, outstanding. Filters, tabs and CSV export.
- **ISP view** (`GET /admin/vendors/:id/overview`; click an ISP in ISPs & Vendors or Live Sites): sites by stage, surveys, monthly cost, accrued / paid / owed, payments, contact. "Live links" column in the vendor list.
- **Disconnect** (`POST /sites/:id/disconnect`) and **Renew** (`POST /sites/:id/renew`) in the site drawer. Migration `009_site_disconnect` (terminated_on, reason, by).
- Dashboard alerts: contract ending within 60 days, contract ended.
- Implementation has a *Disconnected* tab.

**Tested:**
- API 54/54 (new E2E-36 register / alerts / renew, E2E-37 disconnect, E2E-38 ISP view).
- Browser walk-through passes: ISP view, Live Sites (and no amounts for Muthu), renew, disconnect (screenshots 24, 29–31).
- ESLint shows 0 errors; the build passes.


## 2026-11-05 — Bills raised in advance can be submitted

**Client report:** a Cycle 2 bill made with **Next cycle** showed "Not submitted (−30 days)", and the submission date was refused: "Cannot be before the invoice date".

**Cause:** the bill was dated at its period start, 05 Dec 2026, a month ahead. The submission date must be on or after the bill date and cannot be in the future, so no date was valid until 5 December.

**Changed:** a cycle raised before its period starts is dated the day it is raised; the period printed on it is unchanged. Migration `008_advance_bill_date` re-dated such bills not yet submitted (the client's INV/26-27/0005 is now dated 05 Nov 2026, period 05 Dec 2026 – 04 Jan 2027).

**Tested:** API 51/51; E2E-23 checks that an advance bill is dated today and can be submitted today.


## 2026-11-05 — Medium on the bill; OTC and 1st cycle in one first bill

**Client report / request:** "While placing the order the medium was Fiber / Broadband, but on the invoice it shows Leased Line." "The first invoice should include both the OTC and the MRC in one invoice."

**Cause:** the printed invoice always said "Internet leased line service", and the site did not keep the medium. On go-live the engine made two invoices: a separate OTC bill and a cycle 1 bill.

**Changed:**
- Migration `007_site_medium_and_first_bill`: `sites.medium` (filled for existing sites from the winning ISP's survey row, else the order) and `invoices.otc_amount`.
- Bid Win stores the medium on the site. The printed invoice names the service by it ("Broadband internet service 100 Mbps"). The bill drawer shows *Link* and *Made up of*; the site panel shows *Medium*.
- Go-live now creates **one** bill: OTC + 1st cycle MRC (+ static IP), labelled *Cycle 1 + OTC*. The printout has the OTC, the link and the static IPs as separate lines.
- Older sites with a separate OTC bill are never charged the OTC twice. Cancel & re-issue on such an OTC bill merges it with an unpaid cycle 1.

**Tested:**
- API 51/51 (E2E-17, 18, 20–24 and 32 updated; new E2E-35 for older sites).
- Browser walk-through passes: one bill on go-live; the printout has an OTC line and "Broadband internet service 100 Mbps", no "leased line" (screenshot 19).
- ESLint shows 0 errors; the build passes.
- R4.5 (printed invoice) is now checked by the browser run.


## 2026-11-04 (late night) — New ISP from the survey uses the full vendor form

**Client request:** "The add new ISP / vendor from the Feasibility survey doesn't have the other fields such as address."

**Changed:** the vendor form is now one shared component (`features/admin/VendorForm.jsx`), used both by ISPs & Vendors and by **New ISP** in the survey. The survey version has every field (GSTIN, contact, payment terms, bank, address, city, state, pincode, map link / coordinates, notes). The type is fixed to ISP and the Active tick is not shown, since a new ISP picked in a survey must be active. Only the name is required.

**Tested:** browser walk-through passes. Muthu adds ACT Fibernet with its address, pincode and map link from the survey, and the admin's list shows it at *Mysuru · 570001*. ESLint shows 0 errors. API unchanged.


## 2026-11-04 (late night) — Delete a vendor only when nothing uses it

**Client request:** "Unable to delete vendors after they are added. Check carefully, and delete only if they aren't connected to any site, survey or anything else."

**Changed**
- **API `DELETE /admin/vendors/:id`** (masters only). It checks every table that links to a vendor: survey ISP options, quote options, the won quote (ISP and partner), sites and payouts. If any use it, it refuses with what uses it and suggests marking it inactive. The check and the removal run in one transaction with the vendor row locked; the database's own links are a second safeguard. The removal is logged.
- **ISPs & Vendors:** a new **Used in** column (e.g. "1 survey, 2 quotes, 1 site, 1 payout", or *Not used yet*) replaces the Sites column. A red bin button deletes after a confirm, and is greyed out with the reason when the vendor is in use.

**Tested:** API 50/50, including new step E2E-34 (a vendor used only in a survey is refused, then deletable once the survey drops it). The browser walk-through passes: Typo Telecom is deleted, and Jio's bin is disabled after the flow. ESLint shows 0 errors.


## 2026-11-04 (late night) — Add a new ISP from the survey

**Client request:** "There should also be an option to add a new ISP / vendor in the panel when filling the site survey in Feasibility."

**Changed**
- **Survey:** a **New ISP (not in the list)** button opens a short form (name, contact, phone, email, city, pincode, with hints). The ISP is saved to ISPs & Vendors and picked in the first empty survey row, or in a new row.
- **API:** `POST /admin/vendors` is now also allowed for survey users, but only for ISPs. Editing vendors and other types still need masters rights. The same vendor name (any case or spacing) is refused on add and rename (409, shown under the name).
- **Layers:** Escape now closes only the top-most layer, so closing the New ISP form keeps the survey panel open.

**Tested:** API 49/49, including new step E2E-33. The browser walk-through passes: Muthu adds ACT Fibernet from the Mysuru survey, it is picked in the row, and Escape keeps the survey open. ESLint shows 0 errors and the build passes.


## 2026-11-04 (late night) — Documents upload closed; quick actions on one line

**Client request:** "Make document upload not open by default on any panel. Also make the re-assign field engineer dropdown and the Assign button one line, and the same for similar things, as UI/UX."

**Changed**
- **Documents (every panel):** shows the uploaded files plus an **Upload document** button. The type picker and file chooser open on click, with Cancel, and close after the upload. This is one shared component, so it applies to orders, feasibility, quotes, sites and bills.
- **Quick actions on one line:** the shared form component has a new one-line layout (field + button; stacked on phones). It is used for re-assign field engineer, Stop, hand over site, raise / resolve pending item, bid lost and cancel bill.

**Tested:** browser walk-through passes with new checks (0 upload boxes open; the dropdown and Assign button measured on the same line). ESLint shows 0 errors. API unchanged.


## 2026-11-04 (late night) — Feasibility panel: documents up, survey form closed

**Client request:** "Edit survey should not be open by default in this panel. Also move the documents just below the details displayed instead of keeping them last."

**Changed:** in the Feasibility panel, **Documents** now come right after the request details. Once a survey is recorded, it shows as the read-only ISP list plus an **Edit survey** button. The form opens on click, has "Close without saving", and closes again after saving. Recording the *first* survey (status Assigned) still opens the form directly, since that is the next step.

**Tested:** browser walk-through passes with a new check (0 survey forms open after saving; Documents right after Request). ESLint shows 0 errors. API unchanged (48/48).


## 2026-11-04 (late night) — Secondary links and static IP with price

**Client request:** "Some may need static IP with the link as well, so it will also have a price. Some sites may have 2 links, primary and secondary, so there should be an option to know whether it is a secondary link. The rest, by default, are primary."

**Changed**
- **Migration `006_link_role_and_static_ip.js`:** link type (PRIMARY default / SECONDARY) and static IP count on site requests and sites; a static IP charge per month at every price step (survey option, final price, quote options, won quote, site); the IP block allotted on the site; the IP part of each bill (`invoices.ip_amount`).
- **Order and add-site forms:** **Link type** and **Static IP** (not needed / 1 IP / /30–/26 block), with hints.
- **Feasibility:** request shows link type and static IP. The survey asks each ISP's static IP charge, and the final price asks the client's, with the margin. Both appear only when the site needs IPs.
- **Quote & Budget:** ISP and client static IP charge per quote option. Margin and quote value include it, and Bid Win can change it.
- **Implementation:** the site shows link type, static IP and both IP prices. Go-live asks for the **static IPs allotted**, which is required for such sites.
- **Billing:** each cycle bill = link MRC + static IP charge, and the ISP cost includes the ISP's IP charge. The printed invoice shows the static IP as its own line (with the block), and says "secondary / backup link" for a secondary.
- **Tags:** "Secondary" and "Static IP ×n" next to the site name in the order, feasibility, quote, site lists and Site 360.
- Decisions D25 (static IP is monthly; to confirm with the client) and D26; future item G13 (link a secondary to its primary).

**Tested:** API 48/48, including new step E2E-32 (one static-IP site from order to bill). Browser walk-through passes: Mysuru is added as a secondary link with a /29 block and both tags show; its survey asks for the ISP's static IP charge. ESLint shows 0 errors and the build passes.


## 2026-11-04 (night) — Simpler order form; edit and delete orders

**Client request:** "Move the documents up and Add more sites to this order down in the order panel; keep Add more sites closed by default, not even one form open. There is no option to edit or delete a logged order. The New client order form is overwhelming and the single-site request form is simple and clean, so let's go with the single-site form."

**Changed**
- **New client order** now has the single-site layout: Received on + Client, then one site (name, bandwidth, address, city, pincode, medium, maps link, latitude / longitude, client's site ID, contact at site), then the field engineer. Client ref, wanted-by date, received date, client contact and notes sit under a folded **More order details**.
- **Order panel:** Documents moved above **Add more sites to this order**. That section shows only an **Add a site to this order** button; the form (same site fields, one site at a time) opens on click and has Cancel. Order notes are now shown.
- **Edit order** (owner or manager): client, channel, dates, ref, contact, notes, owner. Changing the client moves the order's sites with it; locked once a site has a quote.
- **Delete order** (owner or manager): only while no site has a quote. Removes the order, its site requests and their documents (files too); the Activity Log keeps "ORD-… deleted with FEAS-…".
- **API:** `PATCH /orders/:id` accepts `customerId`; new `DELETE /orders/:id`. Both appear in Swagger.
- **Feasibility page:** the separate "Single site" button and form were removed (D23). Empty-list texts no longer say "paste".

**Tested:** API 47/47, including new step E2E-31. The browser walk-through passes: Muthu logs RailTel's order with the new form, the drawer shows Documents before Add more sites with no site form open, he adds 2 sites one at a time, edits the order, and deletes an order logged by mistake. ESLint shows 0 errors and the production build passes.


## 2026-11-04 (late night) — ISP / vendor address and notes

**Client request:** "ISPs / vendors also have their addresses, which we will use for a future feasibility check to contact ISPs near a new feasibility site and check our ISP records. Implement just the address part, add an optional note to ISPs / vendors and the same optional note for clients, and note the rest for the future."

**Changed**
- **Migration `005_vendor_address_and_notes.js`**, the first JavaScript (Sequelize `queryInterface`) migration:
  - vendors gain address, city, state, pincode, maps link, latitude, longitude and notes;
  - customers gain notes;
  - index on (company, pincode).
- **API** (Joi): pincode, link and coordinate rules. The map location is read from the Google Maps link when coordinates are not typed. Empty values clear a field.
- **ISPs & Vendors screen:**
  - new **Address** section and **Notes**, all with hints (Formik + Yup);
  - a **Location** column (city · pincode, plus a pin icon when a map location is saved).
- **Clients:** an optional **Notes** field, shown on the client page.
- **Future item recorded:** G12 in `06` (nearby-ISP check during feasibility).

**Tested:** API 46/46, including new step E2E-30 (address saved, location from the link, typed coordinates win, a field can be cleared, bad pincode / link / latitude refused, client notes). The browser walk-through passes, with Jio's address and note entered in the real form and its location shown in the list. ESLint shows 0 errors.


## 2026-11-04 (late night) — Order entry is a regular form

**Client request:** "Paste the WhatsApp / email message isn't working well, so let's keep a regular form to fill and submit."

**Changed**
- **New client order** (formerly "Paste client order"):
  - The order part is client, received on / date, client ref, contact name / phone / email, wanted-by date, owner (managers only) and notes.
  - Then one row per site: name, client site ID, Mbps, address, pincode, maps link, contact and phone. **Add site** adds a row, and a bin icon removes one.
  - It starts with one empty site row. Every field has a hint and is checked by Yup (and by Joi on the API).
- **Add more sites to this order** uses the same rows. The paste box is gone.
- **Single-site request** (Feasibility) no longer has the message box.
- The button is renamed on My work, Clients & Orders and Feasibility.
- The map location is still read from the Google Maps link by the server.
- `USER_GUIDE.md` Step 0 and 4.1 were rewritten, along with the README, UAT-06 / UAT-18, R7.2 / R1.2 and decision D22.

**Tested:** browser walk-through passes, with Muthu entering the 3-site RailTel order by hand (screenshot 05-order-form). ESLint shows 0 errors, and the production build passes. The API is unchanged (45/45).


## 2026-11-04 (night) — Hints, validation and the agreed tech stack

**Client request:** "Add hints to the input fields and check validations from frontend and backend. I hope you are following the tech stack." The stack was: Express + PostgreSQL + Sequelize, Socket.io (optional), Docker + Compose + Nginx, React + Vite + Tailwind v4 + Framer Motion, Redux Toolkit + TanStack Query, Formik + Yup, Joi + Yup, Swagger, Winston + Morgan.

**Audit result (said openly to the client):**
- Already in place: Express, PostgreSQL, Joi, Winston + Morgan, React + Vite, Tailwind v4, Framer Motion, Redux Toolkit, TanStack Query.
- Not in place: Sequelize (raw `pg` was used), Formik + Yup, Swagger, Docker / Nginx. Socket.io was installed but unused.

**Changed**
- **Forms:** all of them now use Formik + Yup (`components/form/FormKit.jsx`). Every field has a hint and its own error message, API field errors show under the field, and "Please fix the highlighted fields" appears on submit. Array forms (order sites, survey ISPs, Quote-1/2/3, bulk PO) use FieldArray.
- **Validation:**
  - Shared rule sets: `validation/rules.js` on both sides, with the same patterns.
  - The API was tightened:
    - real GSTIN, phone, pincode, IPv4 and URL formats;
    - names of at least 2 characters;
    - passwords need a letter and a number;
    - the AT sign-off date cannot be in the future or before work start;
    - a not-feasible ISP needs a reason.
  - URL IDs are checked, and upload fields are validated.
  - Uploads are checked on both sides (type, 10 MB).
- **Sequelize:** connection (`config/database.js`), 19 models with associations (`src/models`), Umzug migrations, Sequelize transactions with after-commit hooks. CRUD modules are on models; workflow and report SQL runs through `sequelize.query` (decision D20).
- **Swagger UI** at `/api/docs`, generated from the routes, Joi schemas and permissions (`src/docs/openapi.js`).
- **Socket.io live sync** (`src/realtime`, `frontend/src/api/realtime.js`).
- **Docker / Compose / Nginx:** `docker-compose.yml`, both Dockerfiles, `nginx.conf`, `.env.docker.example`.
- **ESLint** added to the app (`npm run lint`).
- `seed:demo` prints its logins.

**Tested:**
- API 45/45: 29 workflow steps, including new E2E-27 (validation), E2E-28 (Swagger) and E2E-29 (live sync), plus 16 parity checks.
- Browser walk-through: all steps pass, including the new live-sync and validation steps.
- ESLint: 0 errors. Production build passes. The API boots from a production-only install.
- **Not tested: building or running the Docker images (Docker is not installed here).**
- Four defects were caught by these checks and fixed: F11–F14 in `05`.


## 2026-11-04 (late) — "UDIN" is the ISP company itself (Udhith), not a partner

**Client answer:** "It's not Partner or UDIN; it's Udhith, the ISP company name, onboarded by the Platform Admin. So it's basically them who is using the tool."

**What this means in the sketch**
- "B % to UDIN" = the company's **own share** of each won deal.
- "Pending with UDIN" = waiting on **the company itself** (internal work).

**Changed**
- **Budget:** B is shown as "B → *company* share", with the note "Kept by the company", on Bid Win, the quote, Settings and Site 360. The optional "partner" picker on Bid Win was removed.
- **Pending with:** the "Partner" option was replaced by **"Pending with *company* (internal)"**, using the name the Platform Admin gave the company. The dashboard and activity log show the same name.
- **Setup:** "Add a partner" is no longer on the Getting started checklist. The "Name for the partner" setting was removed.
- **Menus:** "ISPs & Partners" is now **"ISPs & Vendors"**: ISPs, contractors, and other vendors you pay. The old "Partner" vendor type is shown as "Other vendor".
- **Migration `004_own_company_share.sql`:** moves any old "partner" pending items to the company and drops the unused partner-name setting.
- **Demo data:** the sample "UDIN Partner Co" is replaced by a contractor. Re-running the demo seed switches the old entry off if nothing uses it.
- **Docs updated:** `USER_GUIDE.md` (glossary entry "Your company"), `README.md`, and the requirement rows R2.4 / R3.3. Decision D2 is now ✅.

**Tested:** API 26/26. E2E-16 now raises "Pending with TechGlora Telecom (internal)", checks it on the dashboard and in the activity log, and checks that the old party code is refused. Browser walk-through: all steps pass, with new checks for "B → … share" and the internal "Pending with" option. Production build passes.

## 2026-11-04 (late) — Generic wording for all companies

**Client request:** "Don't show examples such as Muthu, Fiberwa, Amit / Shanker in Getting started or anywhere. This tool will be used by many, so it should be generic." The client also asked what "Partner / UDIN" means (see `06` D2).

**Changed**
- Removed our team's names, RailTel, and RailTel-style codes from the app:
  - Getting started checklist;
  - role help text;
  - page subtitles, hints and placeholders (sample order message, client name, order ref, site ID);
  - the engineer picker;
  - code comments.
- "UDIN / Partner" is now just **"Partner"** everywhere in the app. The setting is now called "Name for the partner", so each company can use its own term. New migration `003_generic_partner_label.sql` changes the default for new companies; existing companies keep their current name.
- `USER_GUIDE.md` and `README.md` rewritten with generic terms, a glossary (client, site, ISP, partner, field engineer, OTC / MRC), and a neutral sample order. That sample was checked with the order reader.
- `npm run seed:demo` now prints the demo logins and roles when it finishes.
- Not changed: the optional demo data and the automated tests keep the original sample names, because they are test data and never shown to other companies.

**Tested:** API 26/26 · browser walk-through all steps pass ("Pending with Partner" shown for a new company; generic checklist) · production build passes.

## 2026-11-04 (evening) — Platform Admin can edit an onboarded company

**Reported by the client:** "There is no option to edit the onboarded company as a Platform Admin."

**Changed**
- **Companies page:** a pencil button on each row opens **Edit company**. It is pre-filled with the company details (name, code, GSTIN, state, contact, address) and the Company Admin's login (name, sign-in email, phone).
- **API `PATCH /platform/tenants/:id`:**
  - changes only the fields sent, and an empty value now clears a field;
  - also updates the Company Admin's name / email / phone;
  - a duplicate code or email is refused with a clear message;
  - every edit goes to the activity log, listing the fields changed.
- The onboarding form and the edit form share the same company fields.

**Tested**
- API end-to-end: **26/26**. New step E2E-26 covers the edit, sign-in with the new admin email, clearing a field, and the refusals (409, 400, 404, 403).
- Browser walk-through: all steps pass, including the new step 13 (edit company). Screenshot `21-platform-edit-company.png`; the two mobile screenshots are now 22 and 23.
- The first browser run caught a broken page file from this change; it was fixed before the passing run. One older check (suspension) was made to wait for the result instead of a fixed 1 second (F10).
- Production build passes.

## 2026-11-04 (evening) — User guide

- Added `USER_GUIDE.md` at the project root and linked it from `README.md`. It covers:
  - install and start;
  - first-time setup by Platform Admin and Company Admin;
  - who can do what;
  - the full workflow step by step, from the pasted RailTel order to payment and the waterfall split;
  - other tasks: hand-over, add sites, one PO for many sites, search, Site 360;
  - the money rules, the rules the software enforces, and what is not built yet.
- Screen labels, permissions and examples were checked against the code and the E2E figures. No code changed.

## 2026-11-04 (later) — Client correction: RailTel is a client; the field team owns sites to delivery

**What the client told us**
- "RailTel is the client — gives us orders to deliver links at multiple sites, so I need to manage such clients."
- "Muthu / Fiberwa / Amit-Shanker are from our team, who look after feasibility till delivery."
- "RailTel and other clients give orders through WhatsApp or email; Muthu / Fiberwa / Amit-Shanker paste those into this tool to take forward."

**What was wrong in the first build:** RailTel was set up as an ISP and as an "authority" label. The field team could only record surveys. There was no idea of a client order covering many sites.

**Changed**
- **Clients & Orders:**
  - A field engineer pastes the WhatsApp or email order, and **Read message** splits it into sites (site ID, maps location, pincode, bandwidth, contact).
  - One order holds many sites, and more can be added later.
  - The order tracker shows every site's stage. The client view shows all of a client's orders, sites and money.
- **Field Engineer role** (replaces Field Surveyor):
  - The engineer who pastes the order owns its sites through survey → Bid Win → work start → pending items → go-live.
  - Engineers act only on their own sites and see no prices or money.
  - Operations can hand a site over to another engineer.
  - The dashboard has **My work**, and Team has a **workload** table.
- **"Pending with RailTel"** now means pending with the client, shown by the client's own name. "Customer" = the customer at the site. ROW / authority is kept as an extra option.
- **POs:** one client PO can cover several sites of that client.
- **Billing:** the client's site ID and PO go onto the bill. Search finds them.
- **Demo data:** RailTel added as a PSU client. The old RailTel ISP entry is deactivated (not deleted). Existing users migrated to Field Engineer.

**Tested**
- API end-to-end: **25/25** (two new steps: order tracker & client view; workload & hand-over). The main chain now runs as "Muthu pastes RailTel's 3-site WhatsApp order".
- Browser walk-through: all steps pass. Muthu pastes the order in the real UI, surveys, starts work, raises Pending with RailTel and goes live. New screenshots are in `screenshots/`.
- Production build passes.

**Open questions for the client:** D15–D18 in `06` (who records the PO, meaning of "Customer", consolidated billing for RailTel), plus D2 (UDIN) and D12 (contract end).

## 2026-11-04 — Rebuild for an end-to-end synced workflow

**Audit of the previous build** (see `02_IMPLEMENTATION_PLAN.md §1`): the UI ran on mock data, the API kept separate in-memory lists,
there was no login / platform admin / roles, no real PO step, no 1st/2nd cycle billing, a fixed 50/30/20 split, and no documents.

**Built**
- PostgreSQL schema (`Web/backend/src/database/migrations/001_init.sql`): tenants, users, settings, customers, vendors, feasibility + ISP options, quotes + options, sites + blockers, invoices, receipts, waterfall allocations, payouts, documents, activity log. Every table tenant-scoped; foreign keys chain the lifecycle.
- API modules: `auth`, `platform`, `admin` (team, masters, settings, activity), `feasibility`, `quotes`, `sites`, `invoices` (+ billing engine & scheduler), `treasury`, `documents`, `dashboard` (pipeline, alerts, Site 360, search).
- Automatic hand-offs: Feasibility complete → Quote; Bid win → Site; Site live → OTC + Cycle 1 bills; scheduler / Run billing → next cycles; Payment → waterfall split.
- Frontend rebuilt on the existing design system: login + forced password change, Platform console, setup checklist, 5 workflow screens with drawers & steppers, documents, activity, Site 360, global search, printable GST invoice, mobile navigation.
- Demo data script `npm run seed:demo` (company TGT with Muthu / Fiberwa / Amit-Shanker etc.), workflow left empty for the tester.

**Tested**
- API end-to-end: 23/23 steps pass (`npm test`).
- Browser walk-through as 5 different users: all steps pass (`Tracking/automation/uat.browser.js`, screenshots in `Tracking/screenshots/`).
- Production build of the web app passes.
- 6 defects found by these runs were fixed the same day (list in `05_TEST_RESULTS.md`).

**Next**
- Client runs `04_UAT_TEST_SCRIPT.md` and answers the Part C questions.
- Confirm the ❓ items in `06_KNOWN_GAPS_AND_DECISIONS.md`.
