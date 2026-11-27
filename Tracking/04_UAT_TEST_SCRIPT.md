# UAT Test Script — for the client / tester

**Goal:** prove the full journey works without anyone re-typing data. A RailTel order arrives on WhatsApp, a field engineer enters it in the order form, and each site travels to go-live, billing and vendor payout. Each person sees only their own work.

**Time needed:** about 50 minutes. Use a laptop browser (Chrome or Edge).

**How to record results:** tick ✅ or ❌ in the **Result** column and write what you saw in **Notes**. Then copy the table into `05_TEST_RESULTS.md` (Manual UAT sign-off).

## Before you start (developer does this once)

```bash
cd Web/backend && npm install && npm run db:setup && npm run seed:demo && npm run dev   # API  http://localhost:4000
cd Web/frontend && npm install && npm run dev                                          # App  http://localhost:2000
```

| Login | Email | Password |
| :--- | :--- | :--- |
| Platform Admin | `owner@ispflow.local` | `ChangeMe@123` (you will be asked to change it) |
| Company admin | `admin@techglora.local` | `Demo@1234` |
| Field engineers (our team) | `muthu@` · `fiberwa@` · `amit@` **techglora.local** | `Demo@1234` |
| Other demo users | `commercial@` · `ops@` · `billing@` · `finance@` **techglora.local** | `Demo@1234` |

The demo company already has three clients:
- **RailTel Corporation of India Ltd** (PSU / Government);
- HDFC Bank;
- Apollo Pharmacy.

It also has these ISPs and contractor:
- ISPs: Airtel, Tata, Jio and BSNL;
- contractor: FiberLay Contractors. Older demo data may still show "UDIN Partner Co", switched off.

**Tip:** use a normal window for one user and an InPrivate / Incognito window for another, so two people can be signed in at once.

**Sample RailTel WhatsApp order** (the data to enter in UAT-06):

```
Dear Team,
Please check feasibility for below locations. Order Ref: RTL/SR/BLR/2026/118
Bandwidth 100 Mbps ILL each. Contact: Suresh Kumar 9845012345
1. Yesvantpur Station - Site ID: RT-BLR-014
Platform 1 booking office, Yesvantpur, Bengaluru 560022
https://maps.app.goo.gl/abc123?q=13.0234,77.5520
2) KSR Bengaluru Station, Gubbi Thotadappa Rd, Bengaluru 560023, 12.9781, 77.5697 contact Ramesh 9900112233
3. Mysuru Station 50 Mbps Site code: RT-MYS-002 Irwin Rd, Mysuru 570001
```

---

## Part A — Platform Admin → new company (R0.x)

| # | Step | Expected | Result | Notes |
| :- | :--- | :--- | :-: | :--- |
| UAT-01 | Sign in as Platform Admin | Asked to set a new password, then lands on **ISP Companies** | | |
| UAT-02 | **Onboard company** → name, code, GSTIN + admin name/email → Create | A box shows the admin email and a temporary password; company listed as ACTIVE | | |
| UAT-03 | Sign in as that new admin in another window and set a password. Back in Platform: <ul><li>click the **pencil (Edit company)** on the company's row, change the address and the admin's phone, then **Save changes**;</li><li>**Suspend** the company, then **Activate** it again.</li></ul> | The admin's dashboard shows a **Getting started** checklist. The edit form opens already filled in, and the row shows the change after saving. If the admin's email is changed, the admin signs in with the new email and the same password. On suspend, the admin is sent to sign-in with a "suspended" message. | | |
| UAT-04 | As the new company admin, set up the company: <ul><li>**Clients & Orders → Add client**: add a client (type, GSTIN, credit days).</li><li>**ISPs & Vendors**: add 2 ISPs and 1 contractor. For one ISP, fill the **address**, pincode and a Google Maps link, and add a **note**.</li><li>**Team & Roles**: add a **Field Engineer** user.</li><li>**Settings**: fill GSTIN, salary per month and loan EMI.</li></ul> | Each new user gets a temporary password. The checklist completes and disappears. Team & Roles shows a **Field team workload** table. | | |
| UAT-05 | Sign in as the field engineer | Menu shows only: Dashboard, Clients & Orders, Feasibility, Implementation, ISPs & Vendors and Activity. There is **no** Quote, Billing, Payments or Team. The dashboard shows **My work**. | | |

## Part B — The workflow from the sketch (seeded demo company)

| # | Step | Expected | Result | Notes |
| :- | :--- | :--- | :-: | :--- |
| UAT-06 | Sign in as **muthu@**. **My work → New client order**. Pick RailTel and fill the site *Yesvantpur Station* (100 Mbps, address, pincode 560022, maps link, client's site ID RT-BLR-014). Open **More order details** and enter order ref `RTL/SR/BLR/2026/118` and *Suresh Kumar 9845012345*. Try a 5-digit pincode first, then **Log order**. In the order that opens, check that **Documents** come before **Add more sites to this order** and that no site form is open. Click **Add a site to this order** and add *KSR Bengaluru Station* (100 Mbps, 560023, contact Ramesh 9900112233), then again for *Mysuru Station* (RT-MYS-002, 50 Mbps, 570001, **Link type: Secondary**, **Static IP: /29 block**). | The wrong pincode shows a red message under the field and nothing is saved. The order opens with 1 site; the add-site form opens only on click. After adding the two sites, the order shows **3 sites, owner Muthu**; Mysuru shows the tags **Secondary** and **Static IP ×8**. | | |
| UAT-06a | In the same order click **Edit order**: set the wanted-by date and a note, **Save changes**. Then log a test order by mistake and, in it, click **Delete order** and confirm. Finally, as the admin, open an order whose site already has a quote. | The note shows on the order. The mistaken order disappears from the list and the Activity Log says it was deleted. On the quoted order, **Delete order** is greyed out and the client cannot be changed in Edit. | | |
| UAT-06b | As Muthu open Mysuru in **1 · Feasibility** and record Airtel feasible (MRC 5000). Later, for a site with static IPs that reaches go-live, try **Mark site live** without the static IP block, then with `103.21.4.8/29`, and print the cycle bill. | The request shows *Secondary (backup) link* and *Static IP: /29 block · 8 IPs*; the survey asks for each ISP's **static IP charge** per month. Final price, quote and Bid Win show a static IP price. Go-live is refused until the block is entered. The cycle bill has two lines: the link and **Static IP charges (8 IPs: 103.21.4.8/29)**. | | |
| UAT-06c | As Muthu, in a survey click **New ISP (not in the list)** and add an ISP that is not in the list (e.g. *ACT Fibernet*). Then try adding *reliance jio* again. | The new ISP is picked in the survey row and appears in **ISPs & Vendors**. The duplicate is refused with "Reliance Jio is already in ISPs & Vendors" under the name. | | |
| UAT-06d | As admin, in **ISPs & Vendors** add a vendor by mistake and delete it with the bin icon. Then try to delete *Reliance Jio* after it has been used in a survey or site. | The unused vendor is removed (and the Activity Log says so). Jio's bin is greyed out; the **Used in** column shows where it is used. Untick **Active** to hide it instead. | | |
| UAT-07 | In the order, look at the progress bar and the sites table. Click a site row. | Every site shows its stage. Clicking a row opens **Site 360** for that site. | | |
| UAT-08 | Still as Muthu: **1 · Feasibility** ("Only mine" is ticked). Open *Yesvantpur Station*. Add Jio (feasible, OTC/MRC), add Airtel, mark one more ISP *not feasible*, then **Save survey**. | Status becomes **Survey done**. The survey form closes: the panel shows the ISP list and an **Edit survey** button, and **Documents** sit right under the request details. Muthu does **not** see "Finalize price". Signed in as **amit@**, the same site cannot be surveyed. | | |
| UAT-09 | As admin / commercial: choose Jio, enter client OTC/MRC, **Finalize price**, then **Mark feasibility complete**. On *Mysuru Station*, click **Stop → Not feasible** with a reason. | Quote **QTE-…** is created by itself. Mysuru is closed (STOP), and the order tracker shows it as *Stopped*. | | |
| UAT-10 | **2 · Quote.** Quote-1 and Quote-2 are pre-filled with margins. **Mark as sent**, then **Bid win** with A 55 / B 25 / C 20. Also try 50/25/20. | The finalized value and A/B/C amounts are shown; B reads "*your company* share". Site **SITE-…** is created as **Awaiting PO** with **Delivery owner: Muthu**. The 50/25/20 split shows the error "must equal 100%". | | |
| UAT-11 | As admin / ops: in **3 · Implementation**, record the client PO and upload the PO copy. Optional: win a second RailTel site and use **One PO for several sites**. | PO recorded. Muthu (not ops) now sees **Start ISP work**. | | |
| UAT-12 | As **muthu@**: open his site and do the following: <ol><li>**Start ISP work**.</li><li>Raise **Pending with RailTel (client)**, and also one **Pending with *your company* (internal)**.</li><li>Try to go live.</li><li>**Resolve** the pending item.</li><li>Fill the live details (circuit, WAN IP, *AT signed by (RailTel)*).</li><li>**Mark site live**.</li></ol> | The stepper moves at each step and SLA days are counted. Go-live is blocked while the item is open. On live, a message says **1 invoice** was created (the first bill: OTC + 1st cycle). The dashboard alert shows "RailTel…: reason". | | |
| UAT-13 | **4 · Billing** (billing@): open the **Cycle 1 + OTC** bill → check *Made up of* and *Link* → **Print GST invoice** | One bill: *Made up of* OTC ₹20,000 + MRC ₹15,000; *Link* shows the medium chosen on the order. The printable invoice has an OTC line and a link line named by the medium (e.g. *Broadband internet service 100 Mbps*, not *leased line*), total ₹41,300, and shows GSTINs, SAC 998422, CGST/SGST split, amount in words, **RailTel's site ID and PO** | | |
| UAT-14 | Record the **bill submission** (Physical, acknowledged by …) and upload the stamped copy. Click **Run billing** / **Next cycle** for the 2nd cycle. | Due date = submission date + credit days. The 2nd cycle appears as a new bill. | | |
| UAT-15 | **5 · Payments** (finance@): **Record payment** on the submitted bill with a UTR, then **Pay** the vendor. Then open **Clients & Orders → Clients → RailTel**. | The payment message shows the split: Vendor → Loan → Salary reserve. The RailTel page shows orders, all sites, live MRC, billed / received / outstanding / overdue. | | |
| UAT-16 | Type `RT-BLR-014`, the PO number, or the order ref in the top search | The record is found and opens | | |
| UAT-17 | Refresh the browser / restart the API | Everything is still there (nothing is lost) | | |
| UAT-18 | Open the app on a phone (or narrow the window) and log an order as Muthu | The menu becomes a dropdown and there is no sideways page scrolling | | |
| UAT-19 | As admin: **Live Sites**. Use the client, ISP and medium filters, then **Export to Excel (CSV)**. | Every live link is listed with ISP, circuit, contract end, MRC / ISP cost / margin, next bill and outstanding; the tiles add up. The CSV opens in Excel with the same rows. | | |
| UAT-20 | In Live Sites, click the ISP name (or open **ISPs & Vendors** and click an ISP). | The ISP view shows its live / in-delivery / disconnected sites, its surveys, monthly cost, what you owe it and payments made. | | |
| UAT-21 | As **muthu@**: open **Live Sites** and an ISP. | Same sites and links, but no amounts anywhere. | | |
| UAT-22 | As **ravi@** (Operations): open a live site → **Renew contract** (+12 months, renewal PO), then on another site **Disconnect site** (today, reason). | Renew: new contract end shown, alert gone. Disconnect: site moves to *Disconnected*; the running month is billed in full (no pro-rata); a whole month billed in advance after it gets a credit note; no further bills. | | |
| UAT-23 | As **ravi@**: open the disconnected site → **Reconnect site** (today, reason, reconnection charge ₹1,000). | Site is live again. Billing restarts today — or the day after the month already billed, if the link was off for less than that month; the off days are not billed and no day is billed twice. The next bill carries the ₹1,000 charge. | | |
| UAT-24 | As **muthu@** on his live site: **Log link down** (docket no.), then **Mark restored** with the cause. | Dashboard shows "Link down" while open; Live Sites → *Down now*; afterwards the downtime and the 30-day uptime show on the site; the ISP view counts the fault. | | |
| UAT-25 | As **priya@** (Commercial): on a live site → **Change bandwidth / price** (e.g. 100 → 200 Mbps, new MRC). Then **Next cycle** in Billing. | The change applies from the next cycle; the new bill has the new price and bandwidth; older bills unchanged. | | |
| UAT-26 | As **anita@** (Billing): open a bill → **Issue credit note** (₹ amount, reason) → print it. Then open **ISPs & Vendors → an ISP → Record an ISP bill**. | Credit note number, GST and print are right; the bill's outstanding goes down. The ISP bill shows *Matches* or *Over / Under by ₹…* against the expected cost. | | |
| UAT-27 | Disconnect a link in the middle of its billing month. | The whole month is billed (no pro-rata); there is no setting for it. | | |

## Part C — "Is it usable?" questions for the client

| Question | Answer (client) |
| :--- | :--- |
| Does the **New client order** form have every field you need from a client's order? Anything missing or unnecessary? | |
| Who records the client PO in your team — Operations / office, or the field engineer? (now: Operations / Admin) | |
| "Pending with Customer" — is that the person at the site (station master, branch)? "Pending with RailTel" = waiting on the client? | |
| "UDIN" = your own company (answered 2026-11-04). Do "B → *your company* share" and "Pending with *your company* (internal)" read correctly? | |
| Is the waterfall rule right: vendor of that site first, then this month's EMI, then salary reserve up to 3 months? | |
| Billing: monthly in advance from the live date — correct for RailTel? Does RailTel need one bill per site, or one consolidated bill per PO / month? | |
| Which fields were missing or unnecessary on any form? | |
