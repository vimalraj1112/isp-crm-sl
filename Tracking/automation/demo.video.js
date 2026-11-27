/* eslint-disable no-await-in-loop */
/**
 * ISP-Flow workflow demo video — Platform Admin → company set-up → order → feasibility → quote → PO → delivery →
 * site live → first bill → payment → ISP payout → next month's cycle → ISP bill check → Live Sites.
 *
 * Seven browser windows, one per role (each recorded, with a badge "window · role · login" and a visible pointer),
 * narration by Windows text-to-speech, assembled by ffmpeg into one MP4 with captions.
 *
 *   node demo.video.js tts      # narration WAVs + durations
 *   node demo.video.js record   # drives the app, records every window, writes timeline.json
 *   node demo.video.js cards    # title cards as images
 *   node demo.video.js build    # cuts, narrates and joins → ISP-Flow-workflow-demo.mp4 (+ .srt)
 *
 * Env: BASE (app URL), WORK (work folder), FFMPEG (ffmpeg.exe with libx264), PW_MODULE (playwright-core path), VOICE.
 * Run against a FRESH database (see Tracking/video/README.md). Dates of PO, work start and go-live are back-dated
 * so the next monthly cycle can be shown today (said in the narration).
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const BASE = process.env.BASE || 'http://localhost:5174';
const WORK = process.env.WORK || path.join(__dirname, 'demo-work');
const FF = process.env.FFMPEG || 'ffmpeg';
const VOICE = process.env.VOICE || 'Microsoft Zira Desktop';
const W = 1440; const H = 900;
fs.mkdirSync(WORK, { recursive: true });

/* ---------------- dates (India time) ---------------- */
const iso = (d) => d.toISOString().slice(0, 10);
const TODAY = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
const addDays = (s, n) => { const d = new Date(`${s}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
const addMonths = (s, n) => { const d = new Date(`${s}T00:00:00Z`); const day = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n); const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); d.setUTCDate(Math.min(day, last)); return iso(d); };
const LIVE = addDays(addMonths(TODAY, -1), -10); // cycle 1 = LIVE…, cycle 2 has started by today
const C2 = addMonths(LIVE, 1);
const D = {
  orderReceived: addDays(LIVE, -20), po: addDays(LIVE, -12), workStart: addDays(LIVE, -10), live: LIVE,
  submit1: addDays(LIVE, 2), paid1: addDays(LIVE, 25), c2: C2, submit2: addDays(C2, 1), paid2: addDays(TODAY, -1), c1End: addDays(C2, -1)
};
const spoken = (s) => new Date(`${s}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });

/* ---------------- people ---------------- */
const NEWPW = 'Demo@2026';
const TEMP = 'Welcome@123';
const PEOPLE = {
  platform: { n: 1, name: 'Platform Admin', role: 'Platform Admin (TechGlora)', email: 'platform@isp-flow.test', temp: 'Platform@123' },
  admin: { n: 2, name: 'Jay Admin', role: 'Company Admin', email: 'admin@udhith.test', temp: '(issued by Platform Admin)' },
  priya: { n: 3, name: 'Priya', role: 'Commercial Manager', email: 'priya@udhith.test', temp: TEMP, code: 'COMMERCIAL_MANAGER' },
  muthu: { n: 4, name: 'Muthu', role: 'Field Engineer', email: 'muthu@udhith.test', temp: TEMP, code: 'FIELD_ENGINEER' },
  ravi: { n: 5, name: 'Ravi', role: 'Operations / Field Lead', email: 'ravi@udhith.test', temp: TEMP, code: 'OPERATIONS' },
  anita: { n: 6, name: 'Anita', role: 'Billing / Accounts', email: 'anita@udhith.test', temp: TEMP, code: 'BILLING_EXEC' },
  kiran: { n: 7, name: 'Kiran', role: 'Finance / Treasury Head', email: 'kiran@udhith.test', temp: TEMP, code: 'FINANCE_HEAD' }
};
const ORDER = ['platform', 'admin', 'priya', 'muthu', 'ravi', 'anita', 'kiran'];

/* ---------------- title cards ---------------- */
const card = (title, sub, body = '') => `<!doctype html><html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box} body{margin:0;width:${W}px;height:${H}px;font-family:Segoe UI,Arial,sans-serif;color:#fff;
  background:radial-gradient(1200px 700px at 20% 10%,#1d4f9a 0%,#0b2a5b 55%,#071a3a 100%);display:flex;flex-direction:column;justify-content:center;padding:0 110px}
  .k{letter-spacing:.18em;text-transform:uppercase;font-size:15px;color:#9fc0ff;font-weight:600}
  h1{font-size:58px;margin:14px 0 10px;font-weight:700;line-height:1.1} p.s{font-size:23px;color:#d6e3ff;margin:0 0 26px;max-width:1100px;line-height:1.45}
  table{border-collapse:collapse;font-size:17px;width:100%;max-width:1220px} td,th{padding:9px 14px;text-align:left;border-bottom:1px solid rgba(255,255,255,.14)}
  th{color:#9fc0ff;font-weight:600;font-size:14px;text-transform:uppercase;letter-spacing:.08em} td.m{font-family:Consolas,monospace;color:#ffe69a}
  .pill{display:inline-block;background:rgba(255,255,255,.12);border-radius:99px;padding:6px 14px;margin:4px 8px 4px 0;font-size:17px}
  ol{font-size:22px;line-height:1.75;color:#e6eeff;margin:0;padding-left:28px}
</style></head><body><div class="k">ISP-Flow · workflow demo</div><h1>${title}</h1><p class="s">${sub}</p>${body}</body></html>`;
const castTable = () => `<table><tr><th>Window</th><th>Person</th><th>Role</th><th>Login</th><th>First password</th><th>Own password</th></tr>${
  ORDER.map((k) => { const p = PEOPLE[k]; return `<tr><td>${p.n}</td><td>${p.name}</td><td>${p.role}</td><td class="m">${p.email}</td><td class="m">${p.temp}</td><td class="m">${NEWPW}</td></tr>`; }).join('')}</table>`;

/* ---------------- the story: what each scene says and does ---------------- */
// say = spoken text (written for the voice), sub = caption text (defaults to say)
const S = [];
const scene = (id, win, say, run, extra = {}) => S.push({ id, win, say, run, ...extra });

scene('t-intro', 'title', 'Welcome to I S P Flow. In this video we follow one client order from the very beginning: the platform admin onboards an I S P company, the company sets up its team, a client order comes in, and we take one site through feasibility, quote, purchase order, delivery and go-live, then the first bill, the payment and the next month\'s billing cycle.',
  async (w) => w.page.setContent(card('From onboarding to a live link — and the monthly cycle', 'Udhith Tech Solutions delivers internet links to its client RailTel. Seven people, seven browser windows, one shared system.',
    '<ol><li>Platform Admin onboards the company</li><li>Company Admin sets up clients, ISPs and the team</li><li>Order → feasibility → quote → PO → delivery → live</li><li>First bill → payment → ISP payout</li><li>Next month: bill, payment, ISP bill check</li></ol>')),
  { sub: 'Welcome to ISP-Flow. We follow one client order end to end: onboarding, team set-up, order, feasibility, quote, PO, delivery, go-live, first bill, payment and the next monthly cycle.' });
scene('t-cast', 'title', 'Here are the people and their logins. Each one works in a separate browser window, numbered one to seven. Every new user gets a temporary password and must set their own password at the first sign in. In this demo everyone chooses Demo at 2026.',
  async (w) => w.page.setContent(card('The people, their roles and logins', 'Each person works in their own browser window (the badge at the bottom-left of every window shows who it is).', castTable())),
  { sub: 'The people and their logins: each works in a separate window (1–7). Every new user gets a temporary password and sets their own at first sign-in (here: Demo@2026).' });

// ---- Platform Admin
scene('p-login', 'platform', 'Window one is the Platform Admin, the team that runs I S P Flow for many I S P companies. The first sign in uses the password set at installation, and the system immediately asks for a new one.',
  async (w, a) => a.login(w, PEOPLE.platform.email, PEOPLE.platform.temp, NEWPW));
scene('p-onboard', 'platform', 'The Platform Admin onboards a new company: Udhith Tech Solutions, with its short code, G S T number and state, and the name and email of the company\'s own admin. One click creates the company and its admin login.',
  async (w, a) => {
    const p = w.page;
    await a.click(p.getByRole('button', { name: 'Onboard company' }));
    const m = a.modal(p);
    await a.type(m.getByLabel('Company name *'), 'Udhith Tech Solutions');
    await a.type(m.getByLabel('Short code *'), 'UTS');
    await a.type(m.getByLabel('GSTIN'), '29AAFCU5055K1Z3');
    await a.type(m.getByLabel('State', { exact: true }), 'Karnataka');
    await a.type(m.getByLabel('Admin name *'), 'Jay Admin');
    await a.type(m.getByLabel(/^Admin email/), PEOPLE.admin.email);
    await a.click(m.getByRole('button', { name: 'Create company & admin login' }));
    await p.getByText('Temporary password:').first().waitFor();
  });
scene('p-temp', 'platform', 'The system shows a temporary password for the company admin. The Platform Admin passes it on. It works only once: the company admin must replace it at the first sign in.',
  async (w, a) => {
    const txt = await w.page.locator('div[role=dialog]').filter({ hasText: 'Temporary password:' }).textContent();
    PEOPLE.admin.issued = txt.match(/Temporary password:\s*(\S+?)(Sign-in|$)/)[1];
    await a.pause(2500);
    await a.click(w.page.getByRole('button', { name: 'Done' }));
  });

// ---- Company Admin
scene('a-login', 'admin', 'Window two: Jay, the company admin of Udhith Tech Solutions, signs in with that temporary password and sets his own. The dashboard opens with a getting started checklist.',
  async (w, a) => { await a.login(w, PEOPLE.admin.email, PEOPLE.admin.issued, NEWPW); await w.page.getByText('Getting started').first().waitFor(); });
scene('a-settings', 'admin', 'First, company settings: the G S T number and address printed on every invoice, the invoice prefix, and the monthly salary and loan E M I. Those two drive the automatic split of every payment received, so the company always covers the I S P, the loan and salaries first.',
  async (w, a) => {
    const p = w.page;
    await a.nav(w, 'Company Settings');
    await a.type(p.getByLabel('Registered address'), '3rd Floor, MG Road, Bengaluru 560001');
    await a.fill(p.getByLabel('Invoice prefix'), 'UTS');
    await a.fill(p.getByLabel('Monthly salary & overheads (₹)'), '150000');
    await a.fill(p.getByLabel('Loan EMI per month (₹)'), '25000');
    await a.click(p.getByRole('button', { name: 'Save settings' }));
    await a.toast(w);
  });
scene('a-client', 'admin', 'Next, the client. Rail Tel orders internet links for its railway stations. Jay records it once, with its G S T number, credit days and monthly billing. Every order, bill and payment will link back to this client.',
  async (w, a) => {
    const p = w.page;
    await a.nav(w, 'Clients & Orders');
    await a.click(p.getByRole('button', { name: 'Add client' }));
    const m = a.modal(p);
    await a.type(m.getByLabel('Client name *'), 'RailTel Corporation of India Ltd');
    await a.select(m.getByLabel('Type of client'), 'PSU_GOVT');
    await a.type(m.getByLabel('GSTIN'), '29AABCR7176C1ZB');
    await a.type(m.getByLabel(/^State/), 'Karnataka');
    await a.type(m.getByLabel('Contact person'), 'Suresh Kumar');
    await a.click(m.getByRole('button', { name: 'Save' }));
    await p.getByRole('tab', { name: /Clients/ }).click();
    await p.getByRole('cell', { name: /RailTel Corporation/ }).first().waitFor();
  }, { sub: 'Next, the client. RailTel orders internet links for its stations. Recorded once with GSTIN, credit days and monthly billing; every order, bill and payment links back to it.' });
scene('a-isps', 'admin', 'Then the I S Ps the company buys links from: Reliance Geo and Bharti Airtel, with their address and payment terms. These are the companies Udhith pays.',
  async (w, a) => {
    const p = w.page;
    await a.nav(w, 'ISPs & Vendors');
    for (const [name, city] of [['Reliance Jio', 'Bengaluru'], ['Bharti Airtel', 'Bengaluru']]) {
      await a.click(p.getByRole('button', { name: 'Add ISP / vendor' }));
      const m = a.modal(p);
      await a.type(m.getByLabel('Name *'), name);
      await a.type(m.getByLabel('Contact person'), name === 'Reliance Jio' ? 'Enterprise desk' : 'Key accounts');
      await a.type(m.getByLabel('City'), city);
      await a.click(m.getByRole('button', { name: 'Save' }));
      await p.getByRole('cell', { name: new RegExp(`^${name}`) }).first().waitFor();
    }
  }, { sub: 'Then the ISPs the company buys links from — Reliance Jio and Bharti Airtel — with address and payment terms. These are the companies Udhith pays.' });
scene('a-team', 'admin', 'Now the team. Jay creates one login per person and picks the role, which decides what each person can see and do: Priya, commercial manager, prices and quotes. Muthu, field engineer, surveys and delivers sites. Ravi, operations, records client purchase orders. Anita, billing. And Kiran, finance.',
  async (w, a) => {
    const p = w.page;
    await a.nav(w, 'Team & Roles');
    for (const k of ['priya', 'muthu', 'ravi', 'anita', 'kiran']) {
      const u = PEOPLE[k];
      await a.click(p.getByRole('button', { name: 'Add user' }));
      const m = a.modal(p);
      await a.type(m.getByLabel('Full name *'), u.name, 15);
      await a.type(m.getByLabel('Email (login) *'), u.email, 12);
      await a.select(m.getByLabel('Role *'), u.code);
      await a.fill(m.getByLabel(/^Temporary password/), TEMP);
      await a.click(m.getByRole('button', { name: 'Create login' }));
      await a.click(p.getByRole('button', { name: 'Done' }));
    }
  });
scene('a-team-list', 'admin', 'Here is the team with their roles and logins. Each person will now sign in from their own window.',
  async (w, a) => { await a.pause(1500); await a.hover(w.page.getByRole('cell', { name: /Muthu/ }).first()); });

// ---- every user signs in
const LOGIN_SAY = {
  priya: 'Window three: Priya, the commercial manager, signs in and sets her password. She sees feasibility, quotes and budgets, the money side of each site.',
  muthu: 'Window four: Muthu, the field engineer. His menu has no prices, quotes or bills, only the work he takes forward: orders, surveys and delivery of his own sites.',
  ravi: 'Window five: Ravi from operations. He assigns engineers, records client purchase orders and watches delivery on every site.',
  anita: 'Window six: Anita in billing. She prints G S T invoices, records when a bill reaches the client, and follows up payments.',
  kiran: 'Window seven: Kiran, the finance head. He records payments received and pays the I S Ps, the loan and salaries from the automatic split.'
};
for (const k of ['priya', 'muthu', 'ravi', 'anita', 'kiran']) {
  scene(`l-${k}`, k, LOGIN_SAY[k], async (w, a) => { await a.login(w, PEOPLE[k].email, TEMP, NEWPW); await a.pause(800); });
}
scene('grid', 'grid', 'All seven windows are now signed in at the same time, each person seeing only their part. Whatever one person does appears on the others\' screens straight away, without a refresh.',
  async (w, a) => a.pause(500));

// ---- the order
scene('m-order', 'muthu', 'Rail Tel sends an order on WhatsApp for a 100 megabit fibre link at Yesvantpur station. Muthu logs it in the simple order form: the client, the site, bandwidth, medium, address and Rail Tel\'s own site I D, plus the order reference. He owns this site from now until it goes live.',
  async (w, a) => {
    const p = w.page;
    await a.nav(w, 'Clients & Orders');
    await a.click(p.getByRole('button', { name: 'New client order' }).first());
    const m = a.modal(p);
    await a.select(m.getByLabel('Client *'), { label: 'RailTel Corporation of India Ltd' });
    await a.type(m.getByLabel('Site name *'), 'Yesvantpur Station');
    await a.type(m.getByLabel('Bandwidth (Mbps) *'), '100');
    await a.select(m.getByLabel('Medium'), 'FIBER');
    await a.type(m.getByLabel('Address *', { exact: true }), 'Platform 1 booking office, Yesvantpur, Bengaluru', 12);
    await a.type(m.getByLabel('City', { exact: true }), 'Bengaluru');
    await a.type(m.getByLabel('Pincode', { exact: true }), '560022');
    await a.type(m.getByLabel("Client's site ID"), 'RT-BLR-014');
    await a.select(m.getByLabel('Received on'), 'WHATSAPP');
    await a.click(m.getByRole('button', { name: /More order details/ }));
    await a.fill(m.getByLabel('Received date'), D.orderReceived);
    await a.type(m.getByLabel("Client's order / ref no."), 'RTL/SR/BLR/2026/118');
    await a.type(m.getByLabel('Requested by (client contact)'), 'Suresh Kumar');
    await a.click(m.getByRole('button', { name: /Log order/ }));
    await a.drawer(p).getByText(/1 site\(s\)/).first().waitFor();
    await a.pause(1200);
    await a.click(a.drawer(p).getByLabel('Close').first());
  }, { sub: 'RailTel sends an order on WhatsApp for a 100 Mbps fibre link at Yesvantpur station. Muthu logs it: client, site, bandwidth, medium, address, RailTel’s site ID and order reference. He owns the site until it goes live.' });
scene('m-survey', 'muthu', 'Muthu checks which I S Ps can serve the site. Geo is feasible at 420 metres for a one time charge of 10,000 rupees and 8,000 a month. Airtel is also feasible, at 12,000 and 9,000. He saves the survey; he never sees what the client will be charged.',
  async (w, a) => {
    const p = w.page;
    await a.nav(w, '1 · Feasibility');
    await a.click(p.getByRole('cell', { name: /Yesvantpur Station/ }));
    const d = a.drawer(p);
    await a.select(d.getByLabel('ISP', { exact: true }).first(), { label: 'Reliance Jio' });
    await a.type(d.getByLabel('OTC', { exact: true }).first(), '10000');
    await a.type(d.getByLabel('MRC', { exact: true }).first(), '8000');
    await a.type(d.getByLabel('Distance', { exact: true }).first(), '420');
    await a.click(d.getByRole('button', { name: 'Add ISP' }));
    await a.select(d.getByLabel('ISP', { exact: true }).nth(1), { label: 'Bharti Airtel' });
    await a.type(d.getByLabel('OTC', { exact: true }).nth(1), '12000');
    await a.type(d.getByLabel('MRC', { exact: true }).nth(1), '9000');
    await a.click(d.getByRole('button', { name: 'Save survey' }));
    await d.getByText('Feasible ISPs (2/2)').first().waitFor();
    await a.pause(1000);
    await a.click(d.getByLabel('Close').first());
  }, { sub: 'Muthu surveys the ISPs: Jio feasible at 420 m, ₹10,000 one-time + ₹8,000/month; Airtel ₹12,000 + ₹9,000. He saves the survey — he never sees the client price.' });

// ---- Commercial
scene('c-price', 'priya', 'In window three, the survey has already appeared on Priya\'s screen. She picks Geo and sets the client price: 20,000 rupees one time, and 15,000 a month. Then she marks feasibility complete, which creates the quote automatically.',
  async (w, a) => {
    const p = w.page;
    await a.nav(w, '1 · Feasibility');
    await a.click(p.getByRole('cell', { name: /Yesvantpur Station/ }));
    const d = a.drawer(p);
    await a.type(d.getByLabel('Client OTC (one-time) ₹'), '20000');
    await a.type(d.getByLabel('Client MRC (monthly) ₹'), '15000');
    await a.click(d.getByRole('button', { name: 'Finalize price' }));
    await a.click(d.getByRole('button', { name: 'Mark feasibility complete' }));
    await d.getByRole('button', { name: /Open quote/ }).waitFor();
  }, { sub: 'In window 3 the survey is already on Priya’s screen. She picks Jio and sets the client price — ₹20,000 one-time and ₹15,000/month — then marks feasibility complete, which creates the quote.' });
scene('c-quote', 'priya', 'The quote compares the I S P options with the margin on each. Priya sends it to Rail Tel, and when Rail Tel accepts, she confirms the bid win. The system fixes the contract value and splits it into budget A for the I S P, B as the company\'s own share, and C for site work. The site is created for delivery, still owned by Muthu.',
  async (w, a) => {
    const p = w.page;
    await a.click(a.drawer(p).getByRole('button', { name: /Open quote/ }));
    const q = a.drawer(p);
    await q.getByText('Quote comparison').first().waitFor();
    await a.pause(1500);
    await a.click(q.getByRole('button', { name: 'Mark as sent to client' }));
    await a.click(q.getByRole('button', { name: 'Confirm Bid Win' }));
    await q.getByText('Finalized quote value & budgeting').first().waitFor();
    await a.pause(2500);
    await a.click(q.getByLabel('Close').first());
  });

// ---- Operations: PO
scene('o-po', 'ravi', 'Rail Tel issues its purchase order. In window five Ravi opens the new site, records the P O number and date, and uploads the P O copy. Without a P O, delivery cannot start. For this demo we enter September dates for the P O, work and go-live, so we can also show the next monthly cycle today.',
  async (w, a) => {
    const p = w.page;
    await a.nav(w, '3 · Implementation');
    await a.click(p.getByRole('cell', { name: /Yesvantpur Station/ }));
    const d = a.drawer(p);
    await a.type(d.getByLabel('Client PO number *'), 'RTL/PO/2026/8941');
    await a.fill(d.getByLabel('PO date *'), D.po);
    await a.click(d.getByRole('button', { name: 'Record PO received' }));
    await d.getByText('PO & work').first().waitFor();
    const poFile = path.join(WORK, 'RailTel-PO-8941.pdf');
    fs.writeFileSync(poFile, '%PDF-1.4 demo purchase order');
    await a.click(d.getByRole('button', { name: 'Upload document' }));
    await d.locator('select[aria-label="Document type"]').selectOption('PO_COPY');
    await d.locator('input[type=file]').setInputFiles(poFile);
    await d.getByRole('link', { name: /RailTel-PO-8941/ }).waitFor();
    await a.pause(1000);
    await a.click(d.getByLabel('Close').first());
  }, { sub: `RailTel issues its PO. Ravi records the PO number and date and uploads the copy — without a PO, delivery cannot start. (For this demo the PO, work and go-live are dated in September, so the next monthly cycle can be shown today.)` });

// ---- Field engineer: delivery
scene('m-work', 'muthu', `Back in window four, Muthu starts the work with Geo: the work order number and the start date, ${spoken(D.workStart)}. The delivery S L A of 30 days starts counting.`,
  async (w, a) => {
    const p = w.page;
    await a.nav(w, '3 · Implementation');
    await a.click(p.getByRole('cell', { name: /Yesvantpur Station/ }));
    const d = a.drawer(p);
    await a.type(d.getByLabel(/Work order no/), 'WO-JIO-001');
    await a.fill(d.getByLabel('Work start date *'), D.workStart);
    await a.click(d.getByRole('button', { name: 'Start ISP work' }));
    await d.locator('select[aria-label="Pending with"]').waitFor();
  }, { sub: `Muthu starts the work with Jio: work order number and start date (${spoken(D.workStart)}). The 30-day delivery SLA starts counting.` });
scene('m-pending', 'muthu', 'The station needs Rail Tel\'s approval for rack space, so Muthu marks the site as pending with Rail Tel. While anything is pending, the site cannot go live, and the dashboard shows who it is waiting on. When Rail Tel approves, he resolves it.',
  async (w, a) => {
    const d = a.drawer(w.page);
    await a.select(d.locator('select[aria-label="Pending with"]'), 'CLIENT');
    await a.type(d.getByLabel('Reason'), 'RailTel approval for rack space at the station');
    await a.click(d.getByRole('button', { name: 'Raise' }));
    await d.getByText('Resolve every pending item').first().waitFor();
    await a.pause(1500);
    await a.type(d.getByLabel('Resolution'), 'RailTel approved the rack space');
    await a.click(d.getByRole('button', { name: 'Resolve' }));
    await d.getByLabel('Circuit ID *').waitFor();
  }, { sub: 'The station needs RailTel’s approval for rack space: Muthu marks the site “pending with RailTel”. While pending, it cannot go live and the dashboard shows who it waits on. Approved → resolved.' });
scene('m-live', 'muthu', `The link is up. Muthu fills the live details: live date ${spoken(D.live)}, Geo\'s circuit I D, the W A N I P, and who signed the acceptance test for Rail Tel. Marking the site live starts billing automatically.`,
  async (w, a) => {
    const d = a.drawer(w.page);
    await a.fill(d.getByLabel('Live date *'), D.live);
    await a.type(d.getByLabel('Circuit ID *'), 'JIO/BLR/ILL/7781');
    await a.type(d.getByLabel('WAN IP / subnet *'), '103.24.120.45/30');
    await a.type(d.getByLabel('Latency (ms)'), '8');
    await a.fill(d.getByLabel('AT sign-off date *'), D.live);
    await a.type(d.getByLabel(/^AT signed by/), 'RailTel SR – Suresh');
    await a.click(d.getByRole('button', { name: 'Mark site live & start billing' }));
    await d.getByText('Site live details').first().waitFor();
    await a.toast(w);
  }, { sub: `The link is up. Muthu enters the live date (${spoken(D.live)}), Jio’s circuit ID, WAN IP and who signed the acceptance test. Marking it live starts billing automatically.` });

// ---- Billing: first bill
scene('b-first', 'anita', 'In window six, the first bill is already waiting for Anita. It is one invoice that carries the one time charge and the first month together: 20,000 plus 15,000, plus G S T.',
  async (w, a) => {
    const p = w.page;
    await a.nav(w, '4 · Billing');
    await a.click(p.locator('tbody tr').first());
    await a.drawer(p).getByText('Made up of').first().waitFor();
    await a.pause(1200);
    const [pop] = await Promise.all([p.waitForEvent('popup'), a.click(a.drawer(p).getByRole('button', { name: 'Print GST invoice' }))]);
    await pop.waitForLoadState();
    a.setPopup(pop);
  }, { sub: 'In window 6 the first bill is already waiting for Anita: one invoice with the one-time charge and the first month together — ₹20,000 + ₹15,000 + GST.' });
scene('b-print', 'print', 'She prints the G S T invoice. It shows both G S T numbers, the service by its medium and bandwidth, Rail Tel\'s site I D and P O, and the total in words: 41,300 rupees.',
  async (w, a) => { await a.pause(500); }, { sub: 'The printed GST invoice: both GSTINs, the service by medium and bandwidth, RailTel’s site ID and PO, total ₹41,300 in words.' });
scene('b-submit', 'anita', `Anita sends the bill and records how it reached Rail Tel, physically, stamped on ${spoken(D.submit1)}. The payment due date is worked out from Rail Tel\'s 30 days of credit, and an overdue bill would show on the dashboard.`,
  async (w, a) => {
    await a.closePopup();
    const d = a.drawer(w.page);
    await a.fill(d.getByLabel('Date of submission *'), D.submit1);
    await a.type(d.getByLabel('Acknowledged by *'), 'RailTel Accounts – stamp');
    await a.click(d.getByRole('button', { name: 'Record bill submission' }));
    await d.getByText(/Due date/).first().waitFor();
    await a.pause(1200);
    await a.click(d.getByLabel('Close').first());
  }, { sub: `Anita records how the bill reached RailTel (physical, stamped, ${spoken(D.submit1)}). The due date follows RailTel’s 30 days of credit; an overdue bill would show on the dashboard.` });

// ---- Finance: payment and payouts
scene('f-pay', 'kiran', `Rail Tel pays. In window seven Kiran records the payment with its U T R number, received on ${spoken(D.paid1)}. The system splits it at once: first what is owed to Geo for this site, then this month\'s loan E M I, then the salary reserve.`,
  async (w, a) => {
    const p = w.page;
    await a.nav(w, '4 · Billing');
    await a.click(p.getByRole('tab', { name: /^All/ }));
    await a.click(p.getByRole('cell', { name: /Cycle 1 \+ OTC/ }));
    const d = a.drawer(p);
    await a.fill(d.getByLabel('Received on *'), D.paid1);
    await a.type(d.getByLabel('UTR / cheque no. *'), 'RTLR0001');
    await a.click(d.getByRole('button', { name: 'Record payment received' }));
    await d.getByText('Payments & split').first().waitFor();
    await d.getByText('Payments & split').first().scrollIntoViewIfNeeded();
    await a.pause(1500);
    await a.click(d.getByLabel('Close').first());
  }, { sub: `RailTel pays. Kiran records the payment with its UTR (${spoken(D.paid1)}). It is split at once: first what is owed to Jio for this site, then the loan EMI, then the salary reserve.` });
scene('f-payout', 'kiran', 'On the payments page Kiran sees what each site owes its I S P, and how much of it is already funded. He pays Geo the 18,000 rupees for installation and the first month.',
  async (w, a) => {
    const p = w.page;
    await a.nav(w, '5 · Payments');
    await p.getByText('Vendor payable by site').first().waitFor();
    await a.pause(1200);
    await a.click(p.getByRole('row', { name: /SITE-/ }).getByRole('button', { name: 'Pay' }));
    await a.type(a.modal(p).getByLabel('UTR / reference *'), 'HDFC-VP-0001');
    await a.click(a.modal(p).getByRole('button', { name: 'Record payout' }));
    await a.toast(w);
  }, { sub: 'Payments shows what each site owes its ISP and how much is funded. Kiran pays Jio ₹18,000 (installation + first month).' });

// ---- Next month
scene('t-month2', 'title', `A month later. The second billing cycle started on ${spoken(D.c2)}. Here is how the monthly routine runs.`,
  async (w) => w.page.setContent(card('The next month', `Cycle 2 of Yesvantpur Station started on ${spoken(D.c2)}. The monthly routine: bill → submit → payment → ISP bill check → pay the ISP.`)),
  { sub: `A month later: cycle 2 started on ${spoken(D.c2)}. The monthly routine.` });
scene('b-run', 'anita', 'The next bill of every live site is created automatically every few hours. Anita can also run it at once. The cycle two bill appears: one month of 15,000 rupees plus G S T, with no one time charge this time.',
  async (w, a) => {
    const p = w.page;
    await a.nav(w, '4 · Billing');
    await a.click(p.getByRole('button', { name: /Run billing/ }));
    await a.toast(w);
    await a.click(p.getByRole('tab', { name: /Not submitted/ }));
    await a.click(p.getByRole('cell', { name: /Cycle 2/ }).first());
    await a.drawer(p).getByRole('heading', { name: 'Bill submission' }).waitFor();
  }, { sub: 'The next bill of every live site is created automatically; Anita can also run it now. Cycle 2: one month, ₹15,000 + GST, no one-time charge.' });
scene('b-submit2', 'anita', `She submits it to Rail Tel by email on ${spoken(D.submit2)}.`,
  async (w, a) => {
    const d = a.drawer(w.page);
    await a.select(d.getByLabel('Submission mode'), 'EMAIL');
    await a.fill(d.getByLabel('Date of submission *'), D.submit2);
    await a.click(d.getByRole('button', { name: 'Record bill submission' }));
    await d.getByText(/Due date/).first().waitFor();
    await a.pause(800);
    await a.click(d.getByLabel('Close').first());
  });
scene('f-pay2', 'kiran', 'Kiran records Rail Tel\'s payment for the second month. Again the split covers Geo\'s 8,000 first.',
  async (w, a) => {
    const p = w.page;
    await a.nav(w, '4 · Billing');
    await a.click(p.getByRole('tab', { name: /^All/ }));
    await a.click(p.getByRole('cell', { name: /Cycle 2/ }).first());
    const d = a.drawer(p);
    await a.fill(d.getByLabel('Received on *'), D.paid2);
    await a.type(d.getByLabel('UTR / cheque no. *'), 'RTLR0002');
    await a.click(d.getByRole('button', { name: 'Record payment received' }));
    await d.getByText('Payments & split').first().waitFor();
    await a.pause(1200);
    await a.click(d.getByLabel('Close').first());
  }, { sub: 'Kiran records RailTel’s payment for month 2; again the split covers Jio’s ₹8,000 first.' });
scene('f-ispbill', 'kiran', `Geo sends its own bill for the first month. Kiran opens Geo in I S Ps and vendors, which lists every site Geo serves, its surveys, faults and what is owed. He records the bill: 18,000 rupees for ${spoken(D.live)} to ${spoken(D.c1End)}. The system checks it against what Udhith expected to pay, and it matches.`,
  async (w, a) => {
    const p = w.page;
    await a.nav(w, 'ISPs & Vendors');
    await a.click(p.getByRole('cell', { name: /^Reliance Jio/ }).first());
    const d = a.drawer(p);
    await d.getByText('At a glance').first().waitFor();
    await a.pause(1500);
    await a.click(d.getByRole('button', { name: 'Record an ISP bill' }));
    await a.type(d.getByLabel('Bill no. *'), 'JIO/ENT/2026/5512');
    await a.fill(d.getByLabel('Bill date *'), D.c2);
    await a.fill(d.getByLabel('Period from *'), D.live);
    await a.fill(d.getByLabel('Period to *'), D.c1End);
    await a.type(d.getByLabel('Amount before GST (₹) *'), '18000');
    await a.type(d.getByLabel('GST (₹)', { exact: true }), '3240');
    await a.click(d.getByRole('button', { name: 'Record ISP bill' }));
    await a.toast(w);
    await d.getByText('Matches').first().scrollIntoViewIfNeeded();
    await a.pause(1000);
  }, { sub: `Jio sends its own bill for month 1. Kiran opens Jio (its sites, surveys, faults, what is owed) and records the bill: ₹18,000 for ${spoken(D.live)}–${spoken(D.c1End)}. It is checked against what Udhith expected to pay — it matches.` });

// ---- Overview
scene('a-live', 'admin', 'Back to Jay. Live Sites shows every running link in one place: the client, the I S P, circuit, contract end, the monthly price, the I S P cost and the margin, the next bill date and anything outstanding. It can be filtered and exported to Excel.',
  async (w, a) => {
    const p = w.page;
    await p.reload(); await p.waitForTimeout(800);
    await a.nav(w, 'Live Sites');
    await p.getByRole('row', { name: /Yesvantpur Station/ }).first().waitFor();
    await a.pause(1500);
    await a.hover(p.getByRole('row', { name: /Yesvantpur Station/ }));
  });
scene('a-360', 'admin', 'Opening the site shows the full record, and Site 360 shows the whole chain on one screen: order, survey, quote, P O, delivery, every bill and payment, and a timeline of who did what and when. From here the team can also log a link fault, change the bandwidth or price, renew the contract, or disconnect the link.',
  async (w, a) => {
    const p = w.page;
    await a.click(p.getByRole('row', { name: /Yesvantpur Station/ }).getByRole('cell').first());
    await a.drawer(p).getByText('Contract · renew or disconnect').first().waitFor();
    await a.pause(1200);
    await a.click(a.drawer(p).getByRole('button', { name: /Site 360/ }));
    await p.getByText('Site 360 · start to end').first().waitFor();
    await a.pause(1500);
    await p.mouse.wheel(0, 900); await a.pause(1200);
  });
scene('a-dash', 'admin', 'The dashboard brings it together: the pipeline at every stage, money billed and collected, and a needs attention list, so nothing waits unnoticed.',
  async (w, a) => {
    const p = w.page;
    await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
    await a.nav(w, 'Dashboard');
    await p.getByText('Needs attention').first().waitFor();
    await a.pause(1500);
  });
scene('t-end', 'title', 'That is the complete cycle in I S P Flow, from onboarding a company to a live link and its monthly billing, with every person working in their own window on the same live data. Thank you for watching.',
  async (w) => w.page.setContent(card('From order to payment — every month', 'Every step recorded with who did it and when. Every person sees only their part. Every screen updates live.',
    `<div>${ORDER.map((k) => `<span class="pill">${PEOPLE[k].n} · ${PEOPLE[k].role}</span>`).join('')}</div>`)),
  { sub: 'The complete cycle in ISP-Flow — onboarding to a live link and its monthly billing, every person in their own window on the same live data. Thank you for watching.' });

/* ================================ phases ================================ */
const phase = process.argv[2];

const wavInfo = (f) => { const st = fs.statSync(f); return (st.size - 44) / (22050 * 2); };

if (phase === 'tts') {
  const items = S.map((s) => ({ id: s.id, text: s.say }));
  fs.writeFileSync(path.join(WORK, 'narration.json'), JSON.stringify(items, null, 1), 'utf8');
  const ps1 = path.join(WORK, 'tts.ps1');
  fs.writeFileSync(ps1, `param($json, $outDir)
Add-Type -AssemblyName System.Speech
$items = Get-Content -Raw -Encoding UTF8 $json | ConvertFrom-Json
$s = New-Object System.Speech.Synthesis.SpeechSynthesizer
$s.SelectVoice('${VOICE}')
$s.Rate = 0
$fmt = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(22050, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
foreach ($i in $items) { $s.SetOutputToWaveFile((Join-Path $outDir ($i.id + '.wav')), $fmt); $s.Speak($i.text) }
$s.SetOutputToNull()
`, 'utf8');
  execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ps1, path.join(WORK, 'narration.json'), WORK], { stdio: 'inherit' });
  const dur = Object.fromEntries(S.map((s) => [s.id, wavInfo(path.join(WORK, `${s.id}.wav`))]));
  fs.writeFileSync(path.join(WORK, 'durations.json'), JSON.stringify(dur, null, 1));
  console.log(`narration: ${S.length} scenes, ${Math.round(Object.values(dur).reduce((x, y) => x + y, 0))} s`);
}

if (phase === 'record') {
  const { chromium } = require(process.env.PW_MODULE || 'playwright-core');
  const dur = JSON.parse(fs.readFileSync(path.join(WORK, 'durations.json'), 'utf8'));
  const VID = path.join(WORK, 'raw'); fs.rmSync(VID, { recursive: true, force: true }); fs.mkdirSync(VID);
  (async () => {
    const browser = await chromium.launch({ channel: 'chrome', headless: true });
    const wins = {};
    // badge + pointer drawn inside every window
    const overlay = (label) => `(() => {
      const add = () => {
        if (document.getElementById('demo-badge')) return;
        const b = document.createElement('div'); b.id = 'demo-badge';
        b.innerHTML = ${JSON.stringify(label)};
        b.style.cssText = 'position:fixed;left:14px;bottom:14px;z-index:2147483646;pointer-events:none;background:rgba(7,26,58,.92);color:#fff;font:600 13px Segoe UI,Arial;padding:8px 12px;border-radius:10px;box-shadow:0 6px 18px rgba(0,0,0,.25);max-width:260px;line-height:1.35';
        const c = document.createElement('div'); c.id = 'demo-cursor';
        c.style.cssText = 'position:fixed;left:-50px;top:-50px;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;z-index:2147483647;pointer-events:none;background:rgba(255,196,0,.55);border:2px solid #c47f00;transition:transform .12s';
        document.documentElement.appendChild(b); document.documentElement.appendChild(c);
        addEventListener('mousemove', (e) => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }, true);
        addEventListener('mousedown', () => { c.style.transform = 'scale(1.7)'; setTimeout(() => { c.style.transform = 'scale(1)'; }, 180); }, true);
      };
      if (document.readyState === 'loading') addEventListener('DOMContentLoaded', add); else add();
    })();`;
    const open = async (key, label) => {
      const ctx = await browser.newContext({ viewport: { width: W, height: H }, recordVideo: { dir: VID, size: { width: W, height: H } } });
      if (label) await ctx.addInitScript(overlay(label));
      const page = await ctx.newPage();
      const t0 = Date.now();
      page.setDefaultTimeout(15000);
      page.on('pageerror', (e) => console.log(`[${key}] page error: ${e.message}`));
      wins[key] = { key, ctx, page, t0 };
      return wins[key];
    };
    const title = await open('title');
    await title.page.setContent(card('ISP-Flow', 'Workflow demo'));
    for (const k of ORDER) {
      const p = PEOPLE[k];
      const w = await open(k, `<div style="opacity:.75;font-size:11px;letter-spacing:.08em;text-transform:uppercase">Window ${p.n}</div>${p.name} · ${p.role}<div style="opacity:.8;font-weight:400">${p.email}</div>`);
      await w.page.goto(BASE);
    }
    let popup = null;
    // ---- actions with a visible, moving pointer
    const where = async (loc) => { await loc.scrollIntoViewIfNeeded().catch(() => {}); return loc.boundingBox(); };
    const moveTo = async (page, loc) => {
      const b = await where(loc);
      if (b) { await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 14 }); await page.waitForTimeout(120); }
    };
    const pageOf = (loc) => loc.page();
    const one = (loc) => loc.first();
    const a = {
      pause: (ms) => new Promise((r) => setTimeout(r, ms)),
      modal: (page) => page.locator('div[role=dialog]').last(),
      drawer: (page) => page.locator('aside[role=dialog]').last(),
      click: async (l) => { const loc = one(l); await moveTo(pageOf(loc), loc); await loc.click(); await pageOf(loc).waitForTimeout(250); },
      hover: async (l) => { const loc = one(l); await moveTo(pageOf(loc), loc); },
      type: async (l, text, delay = 28) => { const loc = one(l); await moveTo(pageOf(loc), loc); await loc.click(); await loc.fill(''); await loc.pressSequentially(String(text), { delay }); },
      fill: async (l, text) => { const loc = one(l); await moveTo(pageOf(loc), loc); await loc.fill(String(text)); await pageOf(loc).waitForTimeout(200); },
      select: async (l, v) => { const loc = one(l); await moveTo(pageOf(loc), loc); await loc.selectOption(v); await pageOf(loc).waitForTimeout(250); },
      nav: async (w, label) => { const b = w.page.getByRole('button', { name: label, exact: false }).first(); await moveTo(w.page, b); await b.click(); await w.page.waitForTimeout(700); },
      toast: async (w) => (await w.page.locator('[role=status]').last().textContent({ timeout: 8000 }).catch(() => '')) || '',
      setPopup: (p) => { popup = p; wins.print = { key: 'print', page: p, t0: Date.now(), ctx: null }; },
      closePopup: async () => { if (popup) { await popup.close(); popup = null; } },
      login: async (w, email, pw, newPw) => {
        const p = w.page;
        await a.type(p.getByLabel('Email'), email, 22);
        await a.type(p.getByLabel('Password', { exact: true }), pw, 22);
        await a.click(p.getByRole('button', { name: 'Sign in' }));
        await p.getByText('Set your own password').first().waitFor();
        await a.pause(600);
        await a.type(p.getByLabel(/^Temporary password/), pw, 15);
        await a.type(p.getByLabel(/^New password/), newPw, 15);
        await a.type(p.getByLabel('Confirm new password'), newPw, 15);
        await a.click(p.getByRole('button', { name: 'Update password' }));
        await p.getByText('Set your own password').waitFor({ state: 'detached' });
        await p.waitForTimeout(700);
      }
    };
    const timeline = [];
    await a.pause(1500);
    for (const s of S) {
      const w = s.win === 'grid' ? title : s.win === 'print' ? null : wins[s.win];
      const start = Date.now();
      console.log(`▶ ${s.id} (${s.win})`);
      if (s.win !== 'print') await s.run(w, a); else await s.run(wins.print, a);
      const need = (dur[s.id] + 0.7) * 1000;
      const spent = Date.now() - start;
      if (spent < need) await a.pause(need - spent);
      const end = Date.now();
      timeline.push({ id: s.id, win: s.win, start, end, say: s.say, sub: s.sub || s.say });
    }
    await a.pause(800);
    const t0s = Object.fromEntries(Object.entries(wins).map(([k, v]) => [k, v.t0]));
    const videos = {};
    for (const [k, v] of Object.entries(wins)) videos[k] = await v.page.video().path();
    for (const v of Object.values(wins)) if (v.ctx) await v.ctx.close();
    // tiles for the grid
    const tctx = await browser.newContext({ viewport: { width: W, height: H } });
    const tp = await tctx.newPage();
    await tp.setContent(card('7 windows', 'Seven people, signed in at the same time — each sees only their part.'));
    await tp.screenshot({ path: path.join(WORK, 'tile1.png') });
    await tp.setContent(card('Live sync', 'A change by one person appears on everyone else\'s screen at once.'));
    await tp.screenshot({ path: path.join(WORK, 'tile2.png') });
    await browser.close();
    fs.writeFileSync(path.join(WORK, 'timeline.json'), JSON.stringify({ t0s, videos, timeline }, null, 1));
    console.log('recorded', timeline.length, 'scenes');
  })().catch((e) => { console.error(e); process.exit(1); });
}

if (phase === 'cards') {
  // Title cards as crisp images (a recorded static page can leave a grey edge in the video)
  const { chromium } = require(process.env.PW_MODULE || 'playwright-core');
  (async () => {
    const CARDS = path.join(WORK, 'cards'); fs.mkdirSync(CARDS, { recursive: true });
    const browser = await chromium.launch({ channel: 'chrome', headless: true });
    const page = await (await browser.newContext({ viewport: { width: W, height: H } })).newPage();
    for (const s of S.filter((x) => x.win === 'title')) {
      await s.run({ page });
      await page.screenshot({ path: path.join(CARDS, `${s.id}.png`) });
    }
    await browser.close();
    console.log('cards done');
  })().catch((e) => { console.error(e); process.exit(1); });
}

if (phase === 'build') {
  const { t0s, videos, timeline } = JSON.parse(fs.readFileSync(path.join(WORK, 'timeline.json'), 'utf8'));
  const OUTDIR = process.env.OUTDIR || WORK;
  const ff = (args) => execFileSync(FF, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' });
  const INTER = path.join(WORK, 'inter'); fs.mkdirSync(INTER, { recursive: true });
  const SEG = path.join(WORK, 'seg'); fs.rmSync(SEG, { recursive: true, force: true }); fs.mkdirSync(SEG);
  // 1. each window's recording → constant 25 fps H.264 with a keyframe every second (fast, exact cutting)
  for (const [k, v] of Object.entries(videos)) {
    const out = path.join(INTER, `${k}.mp4`);
    if (fs.existsSync(out) && fs.statSync(out).mtimeMs > fs.statSync(v).mtimeMs) continue; // already converted
    console.log('transcode', k);
    ff(['-i', v, '-vf', `fps=25,scale=${W}:${H},format=yuv420p`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-g', '25', '-an', out]);
  }
  const VENC = ['-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', '25'];
  const AENC = ['-c:a', 'aac', '-b:a', '128k', '-ar', '44100', '-ac', '2'];
  const list = [];
  const srt = [];
  let clock = 0;
  const ts = (t) => { const ms = Math.round(t * 1000); const h = Math.floor(ms / 3600000); const m = Math.floor(ms / 60000) % 60; const s = Math.floor(ms / 1000) % 60; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };
  timeline.forEach((s, i) => {
    const d = (s.end - s.start) / 1000;
    const wav = path.join(WORK, `${s.id}.wav`);
    const out = path.join(SEG, `${String(i).padStart(3, '0')}.mp4`);
    console.log('segment', s.id, d.toFixed(1), 's');
    if (s.win === 'grid') {
      const keys = ['platform', 'admin', 'priya', 'muthu', 'ravi', 'anita', 'kiran'];
      const ins = [];
      keys.forEach((k) => ins.push('-ss', ((s.start - t0s[k]) / 1000).toFixed(3), '-t', d.toFixed(3), '-i', path.join(INTER, `${k}.mp4`)));
      ins.push('-loop', '1', '-t', d.toFixed(3), '-i', path.join(WORK, 'tile1.png'), '-loop', '1', '-t', d.toFixed(3), '-i', path.join(WORK, 'tile2.png'), '-i', wav);
      const tw = W / 3; const th = H / 3;
      const order = [7, 0, 1, 2, 3, 4, 5, 6, 8]; // tile1, windows 1–7, tile2
      const scale = order.map((n, j) => `[${n}:v]scale=${tw}:${th},setsar=1,fps=25[v${j}]`).join(';');
      const layout = [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => `${c * tw}_${r * th}`)).join('|');
      ff([...ins, '-filter_complex', `${scale};${order.map((_, j) => `[v${j}]`).join('')}xstack=inputs=9:layout=${layout}[v];[9:a]aresample=44100,apad[a]`,
        '-map', '[v]', '-map', '[a]', '-t', d.toFixed(3), ...VENC, ...AENC, out]);
    } else if (s.win === 'title' && fs.existsSync(path.join(WORK, 'cards', `${s.id}.png`))) {
      ff(['-loop', '1', '-t', d.toFixed(3), '-i', path.join(WORK, 'cards', `${s.id}.png`), '-i', wav, '-filter_complex', `[0:v]scale=${W}:${H},fps=25,format=yuv420p[v];[1:a]aresample=44100,apad[a]`,
        '-map', '[v]', '-map', '[a]', '-t', d.toFixed(3), ...VENC, ...AENC, out]);
    } else {
      const src = path.join(INTER, `${s.win}.mp4`);
      const ss = Math.max(0, (s.start - t0s[s.win]) / 1000);
      ff(['-ss', ss.toFixed(3), '-i', src, '-i', wav, '-filter_complex', '[0:v]fps=25,format=yuv420p,tpad=stop_mode=clone:stop_duration=5[v];[1:a]aresample=44100,apad[a]',
        '-map', '[v]', '-map', '[a]', '-t', d.toFixed(3), ...VENC, ...AENC, out]);
    }
    list.push(`file '${out.replace(/\\/g, '/')}'`);
    srt.push(`${i + 1}\n${ts(clock + 0.2)} --> ${ts(clock + d - 0.3)}\n${s.sub}\n`);
    clock += d;
  });
  fs.writeFileSync(path.join(WORK, 'list.txt'), list.join('\n'));
  const joined = path.join(WORK, 'joined.mp4');
  ff(['-f', 'concat', '-safe', '0', '-i', path.join(WORK, 'list.txt'), '-c', 'copy', joined]);
  const srtFile = path.join(OUTDIR, 'ISP-Flow-workflow-demo.srt');
  fs.writeFileSync(srtFile, srt.join('\n'), 'utf8');
  const final = path.join(OUTDIR, 'ISP-Flow-workflow-demo.mp4');
  ff(['-i', joined, '-i', srtFile, '-map', '0', '-map', '1', '-c', 'copy', '-c:s', 'mov_text', '-metadata:s:s:0', 'language=eng', '-movflags', '+faststart', final]);
  console.log(`done: ${final} (${Math.round(clock)} s)`);
}

module.exports = { S, PEOPLE, D };
