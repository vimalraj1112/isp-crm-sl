# Test Results

## 1. Automated API end-to-end — `Web/backend/tests/e2e.workflow.test.js`

Run: `cd Web/backend && npm test` (uses the separate database `isp_flow_test`, wiped on every run).

**Last run: 2026-11-05, after the no-pro-rata decision. 59 passed, 0 failed:** 43 workflow steps below plus 16 validation-parity checks (section 1b).

| Step | What it proves | Result |
| :- | :--- | :-: |
| E2E-01 | Platform Admin sign-in; wrong password rejected | ✅ |
| E2E-02 | Company + Company Admin onboarded; duplicate code rejected; company admin blocked from platform console | ✅ |
| E2E-03 | Suspended company: login refused **and** existing session blocked immediately; re-activation works | ✅ |
| E2E-04 | Field engineers, other roles, **RailTel as a PSU client**, HDFC, ISPs, a contractor. The old "Field Surveyor" role is retired. A+B+C≠100 rejected. | ✅ |
| E2E-05 | RBAC: the field engineer can paste orders, survey and run delivery, but cannot record POs, manage users or see treasury. Billing cannot add clients or log orders. | ✅ |
| E2E-06 | Company B cannot read or edit company A's data | ✅ |
| E2E-07 | **Muthu logs RailTel's 3-site order** (also covers the API's message reader, which the app no longer uses — see `06` D22) (fixture `tests/fixtures/railtel-order.txt`). The tool reads the order ref, contact, and 3 sites with names, site IDs, coordinates, contact and per-site bandwidth. An order is created with 3 requests, all owned by Muthu. He cannot hand a site to Amit. The order screenshot uploads. | ✅ |
| E2E-08 | Single-site email request (HDFC): coordinates, pincode and bandwidth read. An order from another client is refused. Only managers assign. An engineer logging a request owns it and cannot edit a colleague's. | ✅ |
| E2E-09 | Only the owning engineer can record the survey | ✅ |
| E2E-10 | Not-feasible ISP can't be chosen; engineer can't finalize; complete → quote auto-created with Quote-1/2 and the client's site ID | ✅ |
| E2E-11 | STOP closes a site of the order; later edits refused; engineer cannot STOP; maps-link request parses coordinates | ✅ |
| E2E-12 | Quote-1/2/3 margins correct (₹2,00,000 value, ₹94,000 margin) | ✅ |
| E2E-13 | Bid win only after "sent". A/B/C = ₹1,10,000 / ₹50,000 (the company's own share) / ₹40,000. The site is created with **owner Muthu**, RailTel as client, the client site ID and the order code. A second RailTel site is won as well. | ✅ |
| E2E-14 | **One RailTel PO for 2 sites** (₹3,59,000). Rejected: live before PO, billing or engineer recording a PO, the same site listed twice. PO copy upload works; another company cannot attach to our site. | ✅ |
| E2E-15 | Muthu starts work on his site; Amit refused; engineer cannot change owner; target date & SLA-overdue flag | ✅ |
| E2E-16 | **Pending with RailTel (client)**, with the customer at site, and with **our own company (internal)** block go-live. The activity log and dashboard show RailTel and "TechGlora Telecom (internal)" by name. The retired "partner" party is refused. Only the owner can resolve. History is kept. | ✅ |
| E2E-17 | Muthu marks the site live. **One first bill**, *Cycle 1 + OTC*: OTC ₹20,000 + MRC ₹15,000 + GST = ₹41,300, ISP cost ₹18,000, billed **to RailTel** with the RailTel site ID, PO and link medium (Fiber) on it. The client filter works. | ✅ |
| E2E-18 | Run billing creates exactly Cycle 2 (₹17,700, MRC only); second run creates nothing | ✅ |
| E2E-19 | Courier needs AWB; payment before submission refused; due date = submission + 30 days | ✅ |
| E2E-20 | Waterfall: first bill ₹41,000 + TDS 300 → vendor 26,000 + loan 15,000; ₹10,000 → loan 5,000 + salary 5,000. Duplicate UTR / over-payment / vendor over-pay / salary over-draw refused; billing can't pay out | ✅ |
| E2E-21 | Treasury pools and dashboard counts match the chain (2 won, 1 live, 1 PO received, 1 order) | ✅ |
| E2E-22 | Site 360: order → feasibility → … → payouts. 4 documents, 17+ timeline actions including ORDER_CREATED. Search works by PO, by RailTel site ID and by order ref. | ✅ |
| E2E-23 | Cancel & re-issue an unpaid bill; paid bill can't be cancelled; field-level validation errors. A cycle raised in advance (**Next cycle**) is dated today, not its future period start, and can be submitted today | ✅ |
| E2E-24 | **Order tracker and client view.** Stages show 1 live, 1 in delivery, 1 stopped. Billed and received are correct, and the engineer sees no money. More sites can be added to the order, but not by a non-owner. RailTel shows 4 sites, its outstanding amount, and nothing overdue. | ✅ |
| E2E-25 | **Field team workload** and Muthu's "My work" counts are right. Ops hands site 2 to Amit, after which Amit can start work and Muthu cannot. The owner must be able to deliver. A live site's owner is final. | ✅ |
| E2E-26 | **Platform Admin edits a company:** name, code (upper-cased), GSTIN, address, phone, and the admin's name, email and phone. The admin then signs in with the new email and the same password; the old email is refused. A field can be cleared. Refused: duplicate code (409), an email another user has (409), empty or invalid input (400), unknown company (404), a company admin trying it (403). The edit is logged with the fields changed. | ✅ |
| E2E-27 | **API validation.** Bad input is refused, with one message per field: client (GSTIN, phone, email, one-letter name), weak password, order site (pincode, maps link, 0 Mbps), settings (GST > 40, prefix with a dash), live details (bad WAN IP and gateway, future AT date), a not-feasible ISP without a reason, a malformed ID in the URL, and a new password equal to the old one | ✅ |
| E2E-28 | **Swagger / OpenAPI** is generated from the live routes. The order body comes from its Joi schema, permissions are listed, sign-in is public, and the UI loads at `/api/docs` | ✅ |
| E2E-29 | **Socket.io live sync.** Ops hands a site over → the billing user's open socket gets the change. Another company gets nothing. A bad token is refused. | ✅ |
| E2E-30 | **ISP / vendor address and notes**: address, city, state and pincode are saved; latitude / longitude are read from the Google Maps link; typed coordinates win on edit; an address can be cleared; a bad pincode, link or latitude is refused per field; field engineers see the ISP location; a client note is saved and shown on the client page | ✅ |
| E2E-31 | **Edit and delete a client order**: an order logged with one site (city and medium saved); ref, notes and client edited, and the site request moves to the new client; another engineer and the billing user are refused (403); an order whose site has a quote cannot change client or be deleted (400, "Stop the site instead"); the mistaken order is deleted, its site request is gone (404), and the Activity Log records the edit and the deletion with the site code | ✅ |
| E2E-32 | **Secondary link and static IP**: an order with a primary link + /29 block and a secondary link; bad link type / IP count refused; editing a request keeps its link type; ISP static IP charge kept only where IPs are needed; final price, quote options (value and margin include the IP), Bid Win at a changed IP price, and the site all carry it; go-live refused without a valid IP block, accepted with 103.21.4.8/29; the cycle bill is ₹10,200 = ₹9,000 link + ₹1,200 IP (IP part stored separately), ISP cost ₹6,500 includes its IP charge; the OTC bill has no IP part; the order's live MRC includes the IP | ✅ |
| E2E-33 | **New ISP from the survey**: a field engineer adds "ACT Fibernet" (ISP) and it appears in the ISP list; they cannot add a contractor (403) or edit a vendor (403); a user without survey permission cannot add (403); "  reliance JIO " is refused as a duplicate of Reliance Jio (409, error on the name field), and so is renaming to an existing name | ✅ |
| E2E-34 | **Delete a vendor only when unused**: Reliance Jio shows "used in" surveys, sites and payouts and is refused (409, "Mark it inactive instead"); a new ISP used in one survey is refused with "used in 1 survey", and becomes deletable once the survey no longer lists it; a field engineer, the billing user (403) and another company (404) cannot delete it; unknown / malformed ids are refused; the removal is logged, and the name can be used again | ✅ |
| E2E-35 | **Sites billed the old way** (separate OTC bill): re-issuing their cycle 1 does not charge the OTC again; **Cancel & re-issue** on the old OTC bill cancels the unpaid cycle 1 too and creates one *Cycle 1 + OTC* bill (OTC + MRC + static IP), with the ISP's OTC cost moved onto it | ✅ |
| E2E-36 | **Live Sites register:** only live / disconnected sites; contract end = live + 12 months; next bill after cycle 3; monthly price ₹15,000 / ISP cost ₹8,000 / margin ₹7,000; billed / received / outstanding. A field engineer gets the links without any price (register and site detail); Operations still sees prices; another company sees none. Contract alerts: "ending within 60 days" and "ended — renew or disconnect"; **Renew** (+11 months with renewal PO; engineer 403, 0 months 400) clears the alert | ✅ |
| E2E-37 | **Disconnect (no pro-rata):** engineer 403; future date, date before live and missing reason refused (400, field error); there is no pro-rata setting. A site live 70 days ago has its cycle 3 (running on the disconnection date) billed **in full** (₹9,000 + ₹1,200, ISP ₹6,500, period to the cycle end). Status TERMINATED with date, reason and who; next-cycle 409; the scheduler skips it; a second disconnect 409; the register shows it as disconnected; Site 360 has SITE_DISCONNECTED | ✅ |
| E2E-38 | **ISP view (Jio):** its live RailTel site and the disconnected Hubballi site, summary counts, monthly cost = sum of live ISP MRC + IP, surveys (feasible), accrued and paid, payouts. Airtel: surveyed, no RailTel site. Field engineer: sites and surveys without prices, payables or payouts. Other company 404; bad id 400 | ✅ |
| E2E-39 | **Reconnect inside a paid period:** engineer 403; date before the disconnection refused (field error); a live site 409. Reconnected today: LIVE, new 12-month contract, cycle numbers continue, and billing restarts **the day after cycle 3 ends** (already billed in full) — nothing billed now. The next bill (advance, dated today): reconnection charge ₹2,000 + full cycle, ISP ₹1,000 + ₹6,500. Disconnected again today, before that period starts: its link part (₹10,200) is credited, ISP cost reduced to ₹1,000, only the ₹2,000 charge stays due | ✅ |
| E2E-40 | **Price / bandwidth change:** Operations 403 (commercial only); an already-billed cycle refused (field error); "nothing changed" refused; saved from the next cycle with history; a second change for the same cycle 409. The next bill: ₹25,000, ISP ₹14,000, 200 Mbps. Cycle 3 cancelled & re-issued keeps ₹15,000 and 100 Mbps. Field engineer sees the change without prices | ✅ |
| E2E-41 | **Credit note:** engineer 403; more than the bill refused; ₹5,000 → ₹5,900 with GST, outstanding reduced; a credited bill cannot be cancelled. **Faults:** another engineer 403; logged with docket; second open fault 409; dashboard "Link down" and register flag; restore before the fault refused; restored after 2 h → downtime 120 min, uptime < 100%; alert gone; Jio: 1 fault in 90 days, 2 h average restore | ✅ |
| E2E-42 | **ISP bills:** engineer 403; period to before from refused; a wrong amount is flagged (expected > 0, due by payment terms, dashboard alert for Finance); duplicate number 409; removed; a matching bill passes; the ISP view lists it; engineer gets no bills; bad id 400. **Activity masking:** the engineer's activity and Site 360 timeline show "₹ ••" instead of amounts and no site prices; the admin sees ₹2,00,000 | ✅ |
| E2E-43 | **Reconnect after the paid period:** a link switched off 45 days ago is reconnected today → billing starts today, the cycle is billed now from today (no charge), the off days are not billed | ✅ |

## 1b. Frontend ↔ backend validation parity — `Web/backend/tests/validation.parity.test.js`

The same sample values go through the app's Yup rules and the API's Joi rules. Both must accept the good values and reject the bad ones.

| Rule | Examples accepted | Examples rejected | Result |
| :--- | :--- | :--- | :-: |
| Email, phone, GSTIN, pincode | `admin@tgt.local`, `+91 98450 12345`, `29ABCDE1234F1Z5`, `560001` | `a@b`, `12345`, `29ABCDE1234F0Z5`, `060001` | ✅ |
| Password, company code, invoice prefix | `Demo@1234`, `TGT`, `INV2026` | `abcdefgh`, `A`, `INV-` | ✅ |
| IPv4, IPv4/CIDR, URL | `103.24.120.46`, `103.24.120.45/30`, `https://maps.app.goo.gl/x` | `256.1.1.1`, `10.0.0.1/33`, `maps.google.com` | ✅ |
| Names, money, positive money, %, whole numbers, past date | `Al`, `0`, `0.01`, `55.5`, `5`, today | `A`, `-1`, `0`, `100.1`, `5.5`, tomorrow | ✅ |

## 2. Automated browser walk-through (as the client would click) — `Tracking/automation/uat.browser.js`

- Real Chrome, one browser session per role.
- Separate test servers: API on :5055 using `isp_flow_test`, app on :5174. Your own dev data is not touched.
- Screenshots of every step: [`screenshots/`](screenshots/).
- Raw log: [`automation/last-browser-run.json`](automation/last-browser-run.json).

**Last run: 2026-11-04 — all steps passed.** The 2 console 403s in the log are the expected "company suspended" responses from the suspension step.

| # | Step (who) | Outcome |
| :- | :--- | :--- |
| 1 | Platform Admin signs in, forced to set own password; onboards TechGlora Telecom | ✅ |
| 2 | Company Admin: adds **RailTel as a PSU client**, ISPs Jio and Airtel, and a site-work contractor. Creates **Muthu as Field Engineer**, plus billing and finance users. Saves settings. | ✅ |
| 2a | Admin adds *Typo Telecom* by mistake and deletes it (not used anywhere). After the full flow, Reliance Jio's delete button is greyed out, and the list says it is used in 1 survey, 2 quotes, 1 site and 1 payout. (screenshot 23) | ✅ |
| 3 | Muthu sees only his menus and lands on **My work** | ✅ |
| 4 | Muthu: **New client order** (the single-site form: 14 inputs, order details folded) → RailTel + Yesvantpur, ref and contact under **More order details** → **Log order**. In the order: **Documents** above **Add more sites**, no site form open (0). He adds KSR Bengaluru and Mysuru (**Secondary**, **/29 static IP**) one at a time with **Add a site to this order** → 3 sites; Mysuru shows both tags. **Edit order** (wanted-by date, notes) → note shown. An order logged by mistake is **deleted** ("ORD-26-0002 deleted") and leaves the list. (screenshots 06–08) | ✅ |
| 5 | Muthu's Feasibility list ("only mine") shows 3 sites. He records the Jio and Airtel survey and cannot finalize the price. | ✅ |
| 5a | Muthu opens Mysuru: *Secondary (backup) link* and *Static IP /29* are shown, and the survey asks each ISP for its static IP charge (₹400/month saved). (screenshot 11) | ✅ |
| 5b | After saving the survey, the panel shows the ISP list and an **Edit survey** button only (0 forms open); Documents come right after the request details (Request → Documents → Feasible ISPs → Edit survey → Activity). Edit survey opens the form and "Close without saving" closes it. (screenshot 09) | ✅ |
| 5c | Admin's Feasibility panel: the **Re-assign field engineer** dropdown and **Assign** button are on one line (measured in the browser). The pending-item **Raise** and **Resolve** forms are one-line too. (screenshots 12, 16) | ✅ |
| 5d | Every Documents section shows **Upload document** only (0 upload boxes open); the admin opens it to upload the PO copy, and it closes after the upload. | ✅ |
| 5e | In the Mysuru survey, Muthu clicks **New ISP (not in the list)**. The form has the full vendor fields (address, map, GSTIN, bank, notes). He adds *ACT Fibernet* with its address, pincode 570001 and map link, and it is picked in the empty ISP row; later the admin's ISPs & Vendors list shows it at *Mysuru · 570001*. Pressing Escape on that form closes only the form; the survey stays open. (screenshot 10) | ✅ |
| 6 | Admin finalizes price, completes feasibility, sends the quote and confirms Bid Win. Budget B reads "TechGlora Telecom share". The site opens with **Delivery owner: Muthu**. | ✅ |
| 7 | Admin records the RailTel PO and uploads the PO copy | ✅ |
| 8 | Muthu: start ISP work (no owner picker); the options include "Pending with TechGlora Telecom (internal)" → **Pending with RailTel (client)** (go-live blocked) → resolved → site live. **One** bill is created: *Cycle 1 + OTC*. | ✅ |
| 9 | Billing sees one bill (*Cycle 1 + OTC*), with *Made up of* OTC ₹20,000 + MRC ₹15,000 and *Link* Broadband · 100 Mbps (the medium ordered). The printed GST invoice has an OTC line and a "Broadband internet service 100 Mbps" line and no "leased line" (screenshot 19). Billing submits it; Finance records the payment (Vendor ₹18,000 · Loan ₹20,000 · Salary ₹3,300) and pays the vendor. | ✅ |
| 10 | Admin opens the **RailTel client view**: billed ₹41,300, received ₹41,300, outstanding ₹0. The **order tracker** shows 2 in feasibility and 1 live. | ✅ |
| 11 | Dashboard, Site 360 (34 timeline entries), and search by **RailTel site ID** all work | ✅ |
| 11a | **ISP view:** in ISPs & Vendors, clicking Reliance Jio shows 1 live link (Yesvantpur), its survey, monthly cost, what is owed and the payment made (screenshot 24) | ✅ |
| 11b | **Live Sites:** the Yesvantpur row shows Reliance Jio, Broadband · 100 Mbps, circuit JIO/BLR/ILL/7781, contract end 04 Nov 2027 (364 days left), ₹15,000 / ₹8,000 · margin ₹7,000; tiles add up. Clicking the ISP name opens its view. Muthu's Live Sites shows no ₹ amounts (screenshot 29) | ✅ |
| 11c | **Fault:** Muthu logs the link down with Jio docket JIO-55120 → the admin's Live Sites *Down now* tab lists it (screenshot 30) → Muthu marks it restored. **Price change:** admin changes 100 → 200 Mbps, ₹15,000 → ₹25,000, ISP ₹8,000 → ₹14,000 → "billed from cycle 2 (05 Dec 2026)" (screenshot 31). **Renew** +6 months → "Contract extended to 04 May 2028". **Disconnect** → "SITE-26-0001 disconnected — billing stopped" (the month is billed in full; no credit note); it moves to *Disconnected* (screenshots 32, 33). A **credit note** issued by hand on the paid first bill (₹1,000, outage) → "Credit note INV-CN/26-27/0001 issued"; the bill shows it and *Excess received · refund or adjust* (screenshot 34). **Reconnect** the same day with a ₹1,000 charge → "billing restarts from 05 Dec 2026 (the day after the period already billed)" (screenshot 35) | ✅ |
| 11d | **ISP bill:** in Jio's view, a bill of ₹8,000 for today → "₹10,000 less than the expected ₹18,000: check it with the ISP" | ✅ |
| 12 | Platform suspends the company → billing user is sent back to sign-in; re-activated | ✅ |
| 13 | Platform Admin clicks the edit (pencil) button on the company. The form opens with the company details and the admin login filled in. Address, contact phone and admin phone are changed, then **Save changes** → "Company updated" | ✅ |
| 14 | **Live sync:** while the admin's Orders list is open, Muthu logs an order from his session. It appears on the admin's screen without a reload. Suspending the company also signs out every open session of that company at once. | ✅ |
| 15 | **Validation:** in Add client, typing a one-letter name, a bad GSTIN, phone and email shows 4 messages under the fields, and **no request is sent**. All 10 inputs have a hint. (screenshot 37-validation-errors) | ✅ |
| 16 | At phone width (390 px), the dashboard and Muthu's Clients & Orders page have no horizontal scroll | ✅ |

### Defects found by the test runs and fixed (2026-11-04)

| # | Defect | Fix |
| :- | :--- | :--- |
| F1 | `.local` email addresses rejected — default Platform Admin could never sign in | Email validation no longer requires a public TLD |
| F2 | Surveyor's Activity Log / dashboard / Site 360 / search showed billing & payment data | All four are now filtered by the user's role permissions |
| F3 | Between 00:00 and 05:30 IST "today" was rejected as a future date (server used UTC) | Business timezone `APP_TIMEZONE=Asia/Kolkata` for validation, SLA, due dates and DB session |
| F4 | User of a suspended company stayed on screen with errors | 403 "suspended" now signs the user out with the reason shown on sign-in page |
| F5 | Activity messages showed `₹23600` | Indian grouping `₹23,600` |
| F6 | Dashboard stage cards misaligned; codes wrapped on phones | Layout fixes |
| F7 | **Wrong reading of the sketch**: RailTel was set up as an ISP / authority, and the field team as survey-only users. Reported by the client. | RailTel is now a client with multi-site orders. The field team owns sites from feasibility to delivery. See `06` D2–D4 and D15–D18. |
| F8 | "Pending with" dropdown cut off "RailTel (client)" | Wider dropdown |
| F9 | **No way for the Platform Admin to edit an onboarded company.** Reported by the client. | Edit button and form on the Companies page. The API now also updates the Company Admin's name / email / phone, allows clearing a field, and logs every edit. |
| F11 | Moving to Sequelize: several model columns shared one definition object, so all of them wrote to `gst_pct` and settings were not saved. **Caught by E2E-04.** | Each column now gets its own definition. |
| F12 | A bulk rule replacement turned the payout's "For period" field into a phone field. **Caught by E2E-20.** | Corrected; every phone and name field was re-checked by hand. |
| F13 | Clients & Orders: the filter box used a style that was no longer imported, so the page would have crashed. **Caught by the new ESLint check.** | Import restored. ESLint (`npm run lint`) added to the app. |
| F14 | A browser step read the page 1 second after suspension (flaky); with live sync, all open sessions are signed out | The test waits for the result and signs the admin and Muthu back in |
| F10 | Browser test read the page 1 second after suspension, which was sometimes too early on a cold server | The test now waits up to 6 seconds for the sign-in page or the "suspended" message |

## 3. Manual UAT sign-off (client)

Copy the result table from `04_UAT_TEST_SCRIPT.md` here after testing.

| Tester | Date | UAT-01 … UAT-18 passed | Open issues | Signed off |
| :--- | :--- | :--- | :--- | :-: |
| | | | | ⬜ |
