# ISP-Flow workflow demo video

**File:** `ISP-Flow-workflow-demo.mp4`, with captions built in. They also come as `ISP-Flow-workflow-demo.srt` for players that need a separate file.

The video follows one client order end to end, with seven people each working in their own browser window:

1. **Platform Admin** onboards the ISP company *Udhith Tech Solutions* and its Company Admin.
2. **Company Admin** sets up the company:
   - company settings: GSTIN, address, invoice prefix, salary and loan EMI;
   - the client *RailTel*;
   - the ISPs *Reliance Jio* and *Bharti Airtel*;
   - the team: one login per role.
3. **Each user signs in** in their own window and sets a password. A grid then shows all seven windows signed in at the same time.
4. **Order:** the Field Engineer logs RailTel's WhatsApp order (Yesvantpur Station, 100 Mbps fibre) and **surveys** the ISPs.
5. **Quote:** the Commercial Manager:
   - finalizes the client price;
   - completes feasibility, which creates the quote automatically;
   - sends the quote and confirms the **Bid Win** (budget A / B / C).
6. **PO:** Operations records the **client PO** and uploads the PO copy.
7. **Delivery:** the Field Engineer:
   - starts ISP work;
   - marks the site **pending with RailTel**, then resolves it;
   - marks the site **live**.
8. **First bill:** Billing sees the first bill (OTC + 1st month), prints the GST invoice and records the submission.
9. **Payment:** Finance records the payment (automatic split: ISP → loan EMI → salary reserve) and **pays the ISP**.
10. **Next month:**
    - Billing runs billing and submits the **cycle 2** bill;
    - Finance records the payment;
    - Finance records **Jio's own bill**, which is checked against the expected cost and *matches*.
11. **Overview:** the Company Admin opens **Live Sites**, the site (with Site 360) and the dashboard.

To show the next monthly cycle on the same day, the PO, work-start and go-live dates are **back-dated to September**. The narration says so.

## Logins used in the video (demo database only)

| Window | Person | Role | Login | First password | Own password |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | Platform Admin | Platform Admin | platform@isp-flow.test | Platform@123 | Demo@2026 |
| 2 | Jay Admin | Company Admin | admin@udhith.test | issued by the Platform Admin | Demo@2026 |
| 3 | Priya | Commercial Manager | priya@udhith.test | Welcome@123 | Demo@2026 |
| 4 | Muthu | Field Engineer | muthu@udhith.test | Welcome@123 | Demo@2026 |
| 5 | Ravi | Operations / Field Lead | ravi@udhith.test | Welcome@123 | Demo@2026 |
| 6 | Anita | Billing / Accounts | anita@udhith.test | Welcome@123 | Demo@2026 |
| 7 | Kiran | Finance / Treasury Head | kiran@udhith.test | Welcome@123 | Demo@2026 |

## How it was made (and how to make it again)

The video comes from a script, so it can be re-recorded after the screens change: [`../automation/demo.video.js`](../automation/demo.video.js). The script holds:

- the narration;
- what each person does in each scene;
- the logins.

It runs in three steps:

1. **Narration:** `node demo.video.js tts` turns each scene's text into speech (Windows voice *Microsoft Zira*).
2. **Recording:** `node demo.video.js record` signs in each person in a separate browser window and records every window.
   - Each window has a badge (window number, role, login) and a visible pointer.
   - Each scene lasts at least as long as its narration.
3. **Assembly:** `node demo.video.js build` cuts each scene from the right window's recording and adds its narration.
   - The all-windows grid is built from seven windows at the same moment.
   - The scenes are joined into one MP4 with captions.

**Prerequisites:**

- **A fresh database:** e.g. `isp_flow_demo`, created by `node src/database/migrate.js` with `PLATFORM_OWNER_EMAIL=platform@isp-flow.test` and `PLATFORM_OWNER_PASSWORD=Platform@123`.
- **The API** on that database: `BILLING_SCHEDULER_MINUTES=0`, so the second bill is created by **Run billing** on screen.
- **The frontend**, e.g. `npm run dev`; set `BASE` to its address.
- **Tools:** `playwright-core` with Chrome, and an ffmpeg that includes libx264. Point `PW_MODULE` and `FFMPEG` at them, and `WORK` at a scratch folder.
