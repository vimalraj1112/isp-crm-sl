/* Browser UAT: drives the real UI one role per browser session —
 * Platform Admin → Company Admin (clients, ISPs, team) → Muthu logs RailTel's order (single-site form) and adds 2 more sites on it
 * → Muthu surveys → Admin prices, quotes, wins, records the client PO → Muthu delivers his site
 * (work start, pending with RailTel, go-live) → Billing submits → Finance collects & pays vendor. */
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE || 'http://localhost:5174';
const OUT = process.env.OUT || path.join(__dirname, 'shots');
fs.mkdirSync(OUT, { recursive: true });
const log = [];
const problems = [];
let shotNo = 0;
const step = (s) => { log.push(s); console.log(`• ${s}`); };
const expect = (cond, msg) => { if (!cond) problems.push(msg); };

const run = async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });

  const session = async (name) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    page.on('console', (m) => { if (m.type() === 'error') problems.push(`[${name}] console: ${m.text()}`); });
    page.on('pageerror', (e) => problems.push(`[${name}] page error: ${e.message}`));
    page.on('response', (r) => { if (r.url().includes('/api/') && r.status() >= 500) problems.push(`[${name}] ${r.status()} ${r.url()}`); });
    page.setDefaultTimeout(12000);
    return { ctx, page };
  };
  const shot = async (page, label) => { shotNo += 1; await page.waitForTimeout(600); await page.screenshot({ path: path.join(OUT, `${String(shotNo).padStart(2, '0')}-${label}.png`), fullPage: false }); };
  const toast = async (page) => (await page.locator('[role=status]').last().textContent({ timeout: 8000 }).catch(() => '')) || '';
  const waitToastGone = (page) => page.locator('[role=status]').waitFor({ state: 'detached', timeout: 10000 }).catch(() => {});
  const nav = async (page, label) => { await page.getByRole('button', { name: label, exact: false }).first().click(); await page.waitForTimeout(500); };
  const drawer = (page) => page.locator('aside[role=dialog]');
  const modal = (page) => page.locator('div[role=dialog]').last();

  const login = async (page, email, password, newPassword) => {
    await page.goto(BASE);
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    if (newPassword) {
      await page.getByText('Set your own password').waitFor();
      await page.getByLabel(/^Temporary password/).fill(password);
      await page.getByLabel(/^New password/).fill(newPassword);
      await page.getByLabel('Confirm new password').fill(newPassword);
      await page.getByRole('button', { name: 'Update password' }).click();
      await page.getByText('Set your own password').waitFor({ state: 'detached' });
    }
    await page.waitForTimeout(600);
  };
  const readTempPassword = async (page) => {
    const txt = await page.locator('div[role=dialog]').filter({ hasText: 'Temporary password:' }).textContent();
    const pw = txt.match(/Temporary password:\s*(\S+?)(Sign-in|$)/)[1];
    await page.getByRole('button', { name: 'Done' }).click();
    return pw;
  };

  /* ---------------- A. PLATFORM ADMIN ---------------- */
  const A = await session('platform');
  await login(A.page, 'owner@uat.local', 'Owner@12345', 'Owner@NewPass1');
  step('Platform admin signed in and was forced to set own password');
  await A.page.getByRole('button', { name: 'Onboard company' }).click();
  const m = modal(A.page);
  await m.getByLabel('Company name *').fill('TechGlora Telecom');
  await m.getByLabel('Short code *').fill('TGT');
  await m.getByLabel('GSTIN').fill('29ABCDE1234F1Z5');
  await m.getByLabel('State').fill('Karnataka');
  await m.getByLabel('Admin name *').fill('Jay Admin');
  await m.getByLabel('Admin email *').fill('admin@tgt.local');
  await m.getByRole('button', { name: 'Create company & admin login' }).click();
  const adminTemp = await readTempPassword(A.page);
  step(`Company onboarded; admin temp password issued (${adminTemp.length} chars)`);
  await shot(A.page, 'platform-companies');

  /* ---------------- B. COMPANY ADMIN SETUP ---------------- */
  const B = await session('admin');
  const P = B.page;
  await login(P, 'admin@tgt.local', adminTemp, 'Admin@NewPass1');
  await P.getByText('Getting started').waitFor();
  step('Company admin signed in; getting-started checklist visible');
  await shot(P, 'admin-dashboard-setup');

  await nav(P, 'Clients & Orders');
  await P.getByRole('button', { name: 'Add client' }).click();
  await modal(P).getByLabel('Client name *').fill('RailTel Corporation of India Ltd');
  await modal(P).getByLabel('Type of client').selectOption('PSU_GOVT');
  await modal(P).getByLabel('GSTIN').fill('29AABCR7176C1ZB');
  await modal(P).getByLabel(/^State/).fill('Karnataka');
  await modal(P).getByLabel('Contact person').fill('Suresh Kumar');
  await modal(P).getByRole('button', { name: 'Save' }).click();
  await P.getByRole('tab', { name: /Clients/ }).click();
  await P.getByRole('cell', { name: /RailTel Corporation/ }).waitFor();
  step('Client RailTel (PSU / Government) added under Clients & Orders');

  await nav(P, 'ISPs & Vendors');
  for (const [name, type] of [['Reliance Jio', 'ISP'], ['Bharti Airtel', 'ISP'], ['FiberLay Contractors', 'CONTRACTOR']]) {
    await P.getByRole('button', { name: 'Add ISP / vendor' }).click();
    await modal(P).getByLabel('Name *').fill(name);
    await modal(P).getByLabel('Type').selectOption(type);
    if (name === 'Reliance Jio') {
      // ISP address (for the future nearby-ISP check) and an optional note
      await modal(P).getByLabel('Address', { exact: true }).fill('Jio POP, 5th Floor, Brigade Road, Bengaluru');
      await modal(P).getByLabel('City').fill('Bengaluru');
      await modal(P).getByLabel('Pincode').fill('560025');
      await modal(P).getByLabel('Google Maps link').fill('https://maps.app.goo.gl/jio?q=12.9719,77.6070');
      await modal(P).getByLabel('Notes').fill('Enterprise desk answers fastest in the morning');
      await shot(P, 'vendor-address');
    }
    await modal(P).getByRole('button', { name: 'Save' }).click();
    await P.getByRole('cell', { name: new RegExp(name) }).first().waitFor();
  }
  const jioRow = await P.getByRole('row', { name: /Reliance Jio/ }).first().textContent();
  step(`2 ISPs (Jio, Airtel) + a site-work contractor added; Jio location shown: ${/Bengaluru · 560025/.test(jioRow) ? 'yes' : 'NO'}`);
  expect(/Bengaluru · 560025/.test(jioRow), 'ISP address / pincode not shown in the list');
  // A vendor added by mistake (not used anywhere) can be deleted
  await P.getByRole('button', { name: 'Add ISP / vendor' }).click();
  await modal(P).getByLabel('Name *').fill('Typo Telecom');
  await modal(P).getByRole('button', { name: 'Save' }).click();
  await P.getByRole('cell', { name: /^Typo Telecom/ }).waitFor();
  P.once('dialog', (d) => d.accept());
  await P.getByRole('button', { name: 'Delete Typo Telecom' }).click();
  await P.getByRole('cell', { name: /^Typo Telecom/ }).waitFor({ state: 'detached' });
  step('Vendor added by mistake (not used anywhere) deleted from ISPs & Vendors');

  await nav(P, 'Team & Roles');
  const users = [['Muthu', 'muthu@tgt.local', 'FIELD_ENGINEER'], ['Anita Billing', 'anita@tgt.local', 'BILLING_EXEC'], ['Kiran Finance', 'kiran@tgt.local', 'FINANCE_HEAD']];
  for (const [name, email, role] of users) {
    await P.getByRole('button', { name: 'Add user' }).click();
    await modal(P).getByLabel('Full name *').fill(name);
    await modal(P).getByLabel('Email (login) *').fill(email);
    await modal(P).getByLabel('Role *').selectOption(role);
    await modal(P).getByLabel(/^Temporary password/).fill('Temp@12345');
    await modal(P).getByRole('button', { name: 'Create login' }).click();
    await P.getByRole('button', { name: 'Done' }).click();
  }
  step('Users Muthu (field engineer), Anita (billing), Kiran (finance) created');
  await shot(P, 'admin-team');

  await nav(P, 'Company Settings');
  await P.getByLabel('Monthly salary & overheads (₹)').fill('100000');
  await P.getByLabel('Loan EMI per month (₹)').fill('20000');
  await P.getByLabel('Company GSTIN (printed on invoices)').fill('29ABCDE1234F1Z5');
  await waitToastGone(P);
  await P.getByRole('button', { name: 'Save settings' }).click();
  step(`Settings saved: ${await toast(P)}`);
  await waitToastGone(P);

  /* ---------------- C. MUTHU LOGS RAILTEL'S ORDER (single-site form, then adds 2 sites on the order) ---------------- */
  const D = await session('muthu');
  const M = D.page;
  await login(M, 'muthu@tgt.local', 'Temp@12345', 'Muthu@NewPass1');
  const navLabels = await M.locator('aside nav button').allTextContents();
  step(`Muthu menu: ${navLabels.join(' | ')}`);
  expect(!navLabels.some((l) => /Billing|Payments|Quote/.test(l)), 'Field engineer sees billing / payments / quote menu');
  await M.getByText('My work').waitFor();
  await shot(M, 'muthu-my-work');
  const SITES = [
    { name: 'Yesvantpur Station', ref: 'RT-BLR-014', bw: '100', medium: 'BROADBAND', address: 'Platform 1 booking office, Yesvantpur, Bengaluru', city: 'Bengaluru', pin: '560022', maps: 'https://maps.app.goo.gl/abc123?q=13.0234,77.5520' },
    { name: 'KSR Bengaluru Station', ref: '', bw: '100', address: 'Gubbi Thotadappa Rd, Bengaluru', pin: '560023', contact: 'Ramesh', phone: '9900112233' },
    { name: 'Mysuru Station', ref: 'RT-MYS-002', bw: '50', address: 'Irwin Rd, Mysuru', city: 'Mysuru', pin: '570001', role: 'SECONDARY', ips: '8' }
  ];
  const fillSite = async (box, x) => {
    await box.getByLabel('Site name *').fill(x.name);
    await box.getByLabel('Bandwidth (Mbps) *').fill(x.bw);
    if (x.medium) await box.getByLabel('Medium').selectOption(x.medium);
    if (x.role) await box.getByLabel('Link type').selectOption(x.role);
    if (x.ips) await box.getByLabel('Static IP', { exact: true }).selectOption(x.ips);
    await box.getByLabel('Address *', { exact: true }).fill(x.address);
    if (x.city) await box.getByLabel('City', { exact: true }).fill(x.city);
    await box.getByLabel('Pincode', { exact: true }).fill(x.pin);
    if (x.maps) await box.getByLabel('Google Maps link').fill(x.maps);
    if (x.ref) await box.getByLabel("Client's site ID").fill(x.ref);
    if (x.contact) await box.getByLabel('Contact at site').fill(x.contact);
    if (x.phone) await box.getByLabel('Site contact phone').fill(x.phone);
  };
  await M.getByRole('button', { name: 'New client order' }).first().click();
  const om = modal(M);
  await om.getByLabel('Client *').selectOption({ label: 'RailTel Corporation of India Ltd' });
  await fillSite(om, SITES[0]);
  const inputsShown = await om.locator('input:visible, textarea:visible, select:visible').count();
  await om.getByRole('button', { name: /More order details/ }).click();
  await om.getByLabel("Client's order / ref no.").fill('RTL/SR/BLR/2026/118');
  await om.getByLabel('Requested by (client contact)').fill('Suresh Kumar');
  await om.getByLabel('Their phone').fill('9845012345');
  step(`New client order = the single-site form: ${inputsShown} inputs before "More order details" (client, site, address, map, contacts)`);
  await shot(M, 'order-form');
  await om.getByRole('button', { name: /Log order/ }).click();
  const oz = drawer(M);
  await oz.getByRole('heading', { name: 'RailTel Corporation of India Ltd' }).waitFor();
  await oz.getByText(/1 site\(s\) · owner Muthu/).waitFor();
  step(`Order logged: ${await toast(M)}`);
  // Drawer: Documents come before "Add more sites", and no site form is open until asked for
  const titles = await oz.locator('h3, h4, p').filter({ hasText: /^(Documents|Add more sites to this order)$/ }).allTextContents();
  const openSiteForms = await oz.getByLabel('Site name *').count();
  step(`Order drawer sections: ${titles.join(' → ')}; site forms open before clicking: ${openSiteForms}`);
  expect(titles[0] === 'Documents' && titles[1] === 'Add more sites to this order', `drawer order is ${titles.join(' → ')}`);
  expect(openSiteForms === 0, 'Add-site form is open by default');
  await shot(M, 'order-drawer');
  for (const x of SITES.slice(1)) {
    await oz.getByRole('button', { name: 'Add a site to this order' }).click();
    await fillSite(oz, x);
    if (x === SITES[2]) await shot(M, 'order-add-site');
    await oz.getByRole('button', { name: 'Add site', exact: true }).click();
    await oz.getByRole('button', { name: 'Add a site to this order' }).waitFor();
  }
  await oz.getByText(/3 site\(s\) · owner Muthu/).waitFor();
  step(`Muthu added ${SITES.length - 1} more sites on the order, one at a time: ${SITES.map((x) => x.name).join(' | ')}`);
  const mysuruRow = await oz.getByRole('row', { name: /Mysuru Station/ }).textContent();
  const tagged = /Secondary/.test(mysuruRow) && /Static IP ×8/.test(mysuruRow);
  step(`Mysuru logged as a secondary link with a /29 static IP block; tags shown on the order: ${tagged ? 'yes' : 'NO'}`);
  expect(tagged, 'Secondary / static IP tags not shown on the order');
  // Edit the order
  await oz.getByRole('button', { name: 'Edit order' }).click();
  const eo = modal(M);
  await eo.getByLabel('Client wants it by').fill('2026-12-15');
  await eo.getByLabel('Notes').fill('Client wants all three before the December audit');
  await eo.getByRole('button', { name: 'Save changes' }).click();
  await oz.getByText('Client wants all three before the December audit').waitFor();
  step('Order edited (wanted-by date and notes); notes shown on the order');
  await oz.getByLabel('Close').first().click();
  // Log an order by mistake, then delete it
  await M.getByRole('button', { name: 'New client order' }).first().click();
  await modal(M).getByLabel('Client *').selectOption({ label: 'RailTel Corporation of India Ltd' });
  await fillSite(modal(M), { name: 'Logged by mistake', bw: '10', address: 'Nowhere road', pin: '560001' });
  await modal(M).getByRole('button', { name: /Log order/ }).click();
  await oz.getByText(/1 site\(s\) · owner Muthu/).waitFor();
  const mistakeCode = (await oz.locator('code, [class*=font-mono]').first().textContent()).trim();
  M.once('dialog', (d) => d.accept());
  await oz.getByRole('button', { name: 'Delete order' }).click();
  await oz.waitFor({ state: 'detached' }).catch(() => {});
  const delToast = (await M.locator('[role=status]').filter({ hasText: /deleted/ }).last().textContent({ timeout: 8000 }).catch(() => '')) || 'no toast';
  await M.waitForTimeout(800);
  const stillListed = await M.getByRole('cell', { name: mistakeCode }).count();
  step(`Order logged by mistake deleted: ${delToast}; still in the list: ${stillListed ? 'YES' : 'no'}`);
  expect(!stillListed, 'deleted order still listed');

  /* ---------------- D. MUTHU SURVEYS HIS SITE ---------------- */
  await nav(M, '1 · Feasibility');
  await M.getByRole('cell', { name: /Mysuru Station/ }).waitFor();
  const myRows = await M.locator('tbody tr').count();
  step(`Muthu's feasibility list (only mine): ${myRows} site(s)`);
  await M.getByRole('cell', { name: /Yesvantpur Station/ }).click();
  const dz = drawer(M);
  await dz.getByText('RT-BLR-014').first().waitFor();
  await dz.getByLabel('ISP', { exact: true }).first().selectOption({ label: 'Reliance Jio' });
  await dz.getByLabel('OTC', { exact: true }).first().fill('10000');
  await dz.getByLabel('MRC', { exact: true }).first().fill('8000');
  await dz.getByLabel('Distance', { exact: true }).first().fill('420');
  await dz.getByRole('button', { name: 'Add ISP' }).click();
  await dz.getByLabel('ISP', { exact: true }).nth(1).selectOption({ label: 'Bharti Airtel' });
  await dz.getByLabel('OTC', { exact: true }).nth(1).fill('12000');
  await dz.getByLabel('MRC', { exact: true }).nth(1).fill('9000');
  await dz.getByLabel('Nearest POP (m)').fill('420');
  await dz.getByRole('button', { name: 'Save survey' }).click();
  await dz.getByText('Feasible ISPs (2/2)').waitFor();
  step('Muthu recorded survey: Jio & Airtel feasible with OTC/MRC');
  // After saving, the survey form is closed (only an "Edit survey" button), and Documents sit right after the request details
  await dz.getByRole('button', { name: 'Edit survey' }).waitFor();
  const surveyFormsOpen = await dz.getByRole('button', { name: 'Save survey' }).count();
  const feasTitles = await dz.locator('h4').allTextContents();
  const docsAfterRequest = feasTitles.indexOf('Documents') === feasTitles.indexOf('Request') + 1;
  step(`Feasibility drawer: survey form open after saving: ${surveyFormsOpen}; Documents right after the request details: ${docsAfterRequest ? 'yes' : 'NO'} (${feasTitles.join(' → ')})`);
  expect(surveyFormsOpen === 0, 'Edit survey form open by default');
  expect(docsAfterRequest, 'Documents not right after the request details');
  await shot(M, 'muthu-survey-saved');
  await dz.getByRole('button', { name: 'Edit survey' }).click();
  await dz.getByRole('button', { name: 'Save survey' }).waitFor();
  await dz.getByRole('button', { name: 'Close without saving' }).click();
  const muthuCanFinalize = await dz.getByRole('button', { name: 'Finalize price' }).isVisible().catch(() => false);
  step(`Field engineer sees “Finalize price”: ${muthuCanFinalize ? 'YES (wrong)' : 'no (correct)'}`);
  expect(!muthuCanFinalize, 'Field engineer can see finalize price');
  await dz.getByLabel('Close').first().click();
  // The secondary link with static IPs: its survey asks each ISP for a static IP charge
  await M.getByRole('cell', { name: /Mysuru Station/ }).click();
  await dz.getByText('Secondary (backup) link').waitFor();
  // The ISP Muthu checked is not in the list yet: add it from the survey without leaving it
  await dz.getByRole('button', { name: /New ISP/ }).click();
  const ni = modal(M);
  await ni.getByLabel('ISP name *').fill('ACT Fibernet');
  await ni.getByLabel('Contact person').fill('Kiran');
  await ni.getByLabel('City').fill('Mysuru');
  // Same full form as ISPs & Vendors: address, pincode, map link, GSTIN, bank, notes…
  await ni.getByLabel('Address', { exact: true }).fill('ACT POP, 2nd Floor, Sayyaji Rao Rd, Mysuru');
  await ni.getByLabel('Pincode').fill('570001');
  await ni.getByLabel('Google Maps link').fill('https://maps.app.goo.gl/act?q=12.3100,76.6500');
  const fullForm = (await ni.getByLabel('GSTIN').count()) > 0 && (await ni.getByLabel('Bank details').count()) > 0 && (await ni.getByLabel('Notes').count()) > 0;
  step(`New ISP form from the survey has the full vendor fields (address, map, GSTIN, bank, notes): ${fullForm ? 'yes' : 'NO'}`);
  expect(fullForm, 'New ISP form from the survey is missing vendor fields');
  await shot(M, 'survey-new-isp');
  await ni.getByRole('button', { name: 'Add ISP' }).click();
  await ni.waitFor({ state: 'detached' });
  const picked = await dz.getByLabel('ISP', { exact: true }).first().evaluate((el) => el.options[el.selectedIndex]?.text);
  step(`New ISP added from the survey and picked in the row: ${picked}`);
  expect(picked === 'ACT Fibernet', 'new ISP not picked in the survey row');
  // Escape closes only the New ISP form, not the survey panel underneath
  await dz.getByRole('button', { name: /New ISP/ }).click();
  await modal(M).getByLabel('ISP name *').waitFor();
  await M.keyboard.press('Escape');
  await M.waitForTimeout(500);
  const surveyStillOpen = await dz.getByRole('button', { name: 'Save survey' }).isVisible().catch(() => false);
  step(`Escape on the New ISP form keeps the survey open: ${surveyStillOpen ? 'yes' : 'NO'}`);
  expect(surveyStillOpen, 'Escape closed the survey panel too');
  await dz.getByRole('button', { name: 'Add ISP', exact: true }).click();
  await dz.getByLabel('ISP', { exact: true }).nth(1).selectOption({ label: 'Bharti Airtel' });
  await dz.getByLabel('MRC', { exact: true }).nth(1).fill('6000');
  await dz.getByLabel('MRC', { exact: true }).first().fill('5000');
  await dz.getByLabel('Static IP charge').first().fill('400');
  const ipHint = await dz.getByText(/needs static IP: \/29 block/).isVisible().catch(() => false);
  step(`Mysuru survey: link type shown as secondary; static IP charge asked per ISP: ${ipHint ? 'yes' : 'NO'}`);
  expect(ipHint, 'static IP prompt missing in the survey');
  await shot(M, 'survey-static-ip');
  await dz.getByRole('button', { name: 'Save survey' }).click();
  await dz.getByText(/IP ₹400/).waitFor();
  await dz.getByLabel('Close').first().click();

  /* ---------------- E. ADMIN: PRICE → COMPLETE → QUOTE → WIN → PO ---------------- */
  await P.reload(); await P.waitForTimeout(700);
  await nav(P, '1 · Feasibility');
  await P.getByRole('cell', { name: /Yesvantpur Station/ }).click();
  const dr = drawer(P);
  // Quick actions: the field engineer dropdown and the Assign button sit on one line
  await dr.getByLabel('Field engineer', { exact: true }).waitFor();
  await P.waitForTimeout(700); // let the drawer finish sliding in before measuring
  const selBox = await dr.getByLabel('Field engineer', { exact: true }).boundingBox();
  const btnBox = await dr.getByRole('button', { name: 'Assign', exact: true }).boundingBox();
  const oneLine = selBox && btnBox && Math.abs(selBox.y - btnBox.y) < 6 && btnBox.x > selBox.x + selBox.width - 2;
  step(`Re-assign field engineer: dropdown and Assign button on one line: ${oneLine ? 'yes' : 'NO'}`);
  expect(oneLine, 'Assign button not on the same line as the dropdown');
  await dr.getByLabel('Field engineer', { exact: true }).scrollIntoViewIfNeeded();
  await shot(P, 'feasibility-quick-actions');
  await dr.getByLabel('Client OTC (one-time) ₹').fill('20000');
  await dr.getByLabel('Client MRC (monthly) ₹').fill('15000');
  await dr.getByRole('button', { name: 'Finalize price' }).click();
  await dr.getByRole('button', { name: 'Mark feasibility complete' }).click();
  await dr.getByRole('button', { name: /Open quote/ }).click();
  step('Price finalized, feasibility complete, quote opened from feasibility');
  const dq = drawer(P);
  await dq.getByText('Quote comparison').waitFor();
  await shot(P, 'quote-draft');
  await dq.getByRole('button', { name: 'Mark as sent to client' }).click();
  await dq.getByRole('button', { name: 'Confirm Bid Win' }).click();
  await dq.getByText('Finalized quote value & budgeting').waitFor();
  await shot(P, 'quote-won-budget');
  step(`Bid won; budget shown. ${await dq.getByText(/A → Vendor/).first().textContent()}`);
  const ownShare = await dq.getByText(/B → TechGlora Telecom share/).first().isVisible().catch(() => false);
  step(`Budget B shown as the company's own share: ${ownShare ? 'yes' : 'NO'}`);
  expect(ownShare, 'Budget B is not labelled as the company’s own share');
  await dq.getByRole('button', { name: /Open site/ }).click();

  const ds = drawer(P);
  await ds.getByText('Who & where').waitFor();
  const owner = ((await ds.textContent()).match(/Delivery owner\s*([A-Za-z /]+?)Client/) || [])[1] || '?';
  step(`Site created on Bid Win — delivery owner: ${owner}`);
  expect(owner === 'Muthu', 'Site owner is not Muthu after Bid Win');
  await ds.getByLabel('Client PO number *').fill('RTL/PO/2026/8941');
  await ds.getByRole('button', { name: 'Record PO received' }).click();
  await ds.getByText('PO & work').waitFor();
  const poFile = path.join(__dirname, 'po.pdf');
  fs.writeFileSync(poFile, '%PDF-1.4 sample PO');
  // The upload box is closed until "Upload document" is clicked
  const uploadBoxesOpen = await ds.locator('select[aria-label="Document type"]').count();
  step(`Documents: upload box open before clicking "Upload document": ${uploadBoxesOpen}`);
  expect(uploadBoxesOpen === 0, 'Document upload box open by default');
  await ds.getByRole('button', { name: 'Upload document' }).click();
  await ds.locator('select[aria-label="Document type"]').selectOption('PO_COPY');
  await ds.locator('input[type=file]').setInputFiles(poFile);
  await ds.getByRole('link', { name: 'po.pdf' }).waitFor();
  step('Admin recorded the RailTel PO and uploaded the PO copy');
  await shot(P, 'site-po-received');
  await ds.getByLabel('Close').first().click();

  /* ---------------- F. MUTHU DELIVERS HIS SITE ---------------- */
  await M.reload(); await M.waitForTimeout(700);
  await nav(M, '3 · Implementation');
  await M.getByRole('cell', { name: /Yesvantpur Station/ }).click();
  const mz = drawer(M);
  const ownerSelect = await mz.getByLabel('Delivery owner').isVisible().catch(() => false);
  expect(!ownerSelect, 'Field engineer can change the owner on work start');
  await mz.getByLabel(/Work order no/).fill('WO-JIO-001');
  await mz.getByRole('button', { name: 'Start ISP work' }).click();
  await mz.locator('select[aria-label="Pending with"]').waitFor();
  const partyOptions = await mz.locator('select[aria-label="Pending with"] option').allTextContents();
  step(`Muthu started ISP work. Pending-with options: ${partyOptions.join(' | ')}`);
  expect(partyOptions.some((o) => o === 'Pending with RailTel (client)'), 'Client not offered as “Pending with RailTel”');
  expect(partyOptions.some((o) => o === 'Pending with TechGlora Telecom (internal)'), 'Own company not offered as “Pending with <company> (internal)”');
  await mz.locator('select[aria-label="Pending with"]').selectOption('CLIENT');
  await mz.getByLabel('Reason').fill('RailTel approval for rack space at station');
  await mz.getByRole('button', { name: 'Raise' }).click();
  await mz.getByText('Resolve every pending item').waitFor();
  await mz.getByText('Pending with RailTel (client)').first().waitFor();
  await shot(M, 'site-pending-with-railtel');
  await mz.getByLabel('Resolution').fill('RailTel approved rack space');
  await mz.getByRole('button', { name: 'Resolve' }).click();
  await mz.getByLabel('Circuit ID *').waitFor();
  step('Pending with RailTel (client) raised — go-live blocked — then resolved by Muthu');
  await mz.getByLabel('Circuit ID *').fill('JIO/BLR/ILL/7781');
  await mz.getByLabel('WAN IP / subnet *').fill('103.24.120.45/30');
  await mz.getByLabel('Latency (ms)').fill('8.4');
  await mz.getByLabel('AT signed by (RailTel) *').fill('RailTel SR – Suresh');
  await waitToastGone(M);
  await mz.getByRole('button', { name: 'Mark site live & start billing' }).click();
  step(`Muthu marked the site live → ${await toast(M)}`);
  await mz.getByText('Site live details').waitFor();
  await shot(M, 'site-live');
  await waitToastGone(M);

  /* ---------------- G. BILLING EXEC ---------------- */
  const H = await session('billing');
  await login(H.page, 'anita@tgt.local', 'Temp@12345', 'Anita@NewPass1');
  await nav(H.page, '4 · Billing');
  const pendingRows = await H.page.locator('tbody tr').count();
  step(`Billing (Anita): ${pendingRows} bill(s) in “Not submitted”`);
  expect(pendingRows === 1, `one first bill on go-live (OTC + 1st cycle together), found ${pendingRows}`);
  const firstRow = (await H.page.locator('tbody tr').first().innerText()).replace(/\s+/g, ' ');
  expect(/Cycle 1 \+ OTC/.test(firstRow), `first bill labelled "Cycle 1 + OTC": ${firstRow}`);
  await shot(H.page, 'billing-not-submitted');
  for (let i = 0; i < pendingRows; i += 1) {
    await H.page.locator('tbody tr').first().click();
    const di = drawer(H.page);
    if (i === 0) {
      await di.getByText('Made up of').waitFor();
      const bill = (await di.innerText()).replace(/\s+/g, ' ');
      expect(/OTC ₹20,000(\.00)? \+ MRC ₹15,000/.test(bill), `breakdown shows OTC + MRC: ${bill.slice(0, 400)}`);
      expect(/Broadband · 100 Mbps/.test(bill), 'link medium shown on the bill (Broadband, as ordered)');
      step('First bill = OTC ₹20,000 + 1st month MRC ₹15,000 + GST in ONE invoice; medium Broadband (as ordered)');
      // the printed GST invoice names the service by its medium and lists the OTC as its own line
      const [pop] = await Promise.all([H.page.waitForEvent('popup'), di.getByRole('button', { name: 'Print GST invoice' }).click()]);
      await pop.waitForLoadState();
      const printed = (await pop.locator('body').innerText()).replace(/\s+/g, ' ');
      expect(/One-time installation & commissioning charges \(OTC\)/.test(printed), 'printed bill has the OTC line');
      expect(/Broadband internet service 100 Mbps/.test(printed), `printed bill says Broadband internet service: ${printed.slice(0, 600)}`);
      expect(!/leased line/i.test(printed), 'printed bill does not call a broadband link a leased line');
      await shot(pop, 'invoice-print-first-bill');
      await pop.close();
      step('Printed GST invoice: OTC line + "Broadband internet service 100 Mbps" line, no "leased line"');
    }
    await di.getByLabel('Acknowledged by *').fill('RailTel Accounts – stamp');
    await di.getByRole('button', { name: 'Record bill submission' }).click();
    await di.getByText(/Due date/).waitFor();
    await di.getByLabel('Close').first().click();
    await H.page.waitForTimeout(400);
  }
  step('First bill submitted physically to RailTel (due date computed)');
  const canPayAsBilling = await H.page.getByRole('button', { name: /Record payout/ }).isVisible().catch(() => false);
  expect(!canPayAsBilling, 'Billing exec can see Record payout');

  /* ---------------- H. FINANCE ---------------- */
  const I = await session('finance');
  await login(I.page, 'kiran@tgt.local', 'Temp@12345', 'Kiran@NewPass1');
  await nav(I.page, '4 · Billing');
  await I.page.getByRole('tab', { name: /Submitted/ }).click();
  await I.page.getByRole('cell', { name: /Cycle 1 \+ OTC/ }).click();
  const dp = drawer(I.page);
  await dp.getByLabel('UTR / cheque no. *').fill('RTLR0001');
  await dp.getByRole('button', { name: 'Record payment received' }).click();
  step(`Finance recorded RailTel's payment for the first bill (OTC + 1st month) → ${await toast(I.page)}`);
  await dp.getByText('Payments & split').waitFor();
  await shot(I.page, 'invoice-paid-split');
  await dp.getByLabel('Close').first().click();
  await nav(I.page, '5 · Payments');
  await I.page.getByText('Vendor payable by site').waitFor();
  await shot(I.page, 'treasury');
  await I.page.getByRole('row', { name: /SITE-/ }).getByRole('button', { name: 'Pay' }).click();
  await modal(I.page).getByLabel('UTR / reference *').fill('AXIS-VP-01');
  await waitToastGone(I.page);
  await modal(I.page).getByRole('button', { name: 'Record payout' }).click();
  step(`Vendor payout recorded → ${await toast(I.page)}`);
  await I.page.getByRole('tab', { name: /Payments out/ }).click();
  await shot(I.page, 'treasury-payouts');

  /* ---------------- I. ADMIN: CLIENT VIEW, ORDER TRACKER, SITE 360, SEARCH ---------------- */
  await P.reload(); await P.waitForTimeout(600);
  // Jio is now used (survey, quote, site, payout): it cannot be deleted, and the list says where it is used
  await nav(P, 'ISPs & Vendors');
  const jioUsed = (await P.getByRole('row', { name: /Reliance Jio/ }).first().getByRole('cell').nth(6).textContent()) || '';
  const jioDeleteOff = await P.getByRole('button', { name: 'Delete Reliance Jio' }).isDisabled();
  step(`Reliance Jio delete button disabled: ${jioDeleteOff ? 'yes' : 'NO'}; used in: ${(jioUsed.match(/\d+ survey.*?payouts?/) || ['?'])[0]}`);
  expect(jioDeleteOff, 'A vendor in use can be deleted');
  const actRow = (await P.getByRole('row', { name: /ACT Fibernet/ }).first().textContent()) || '';
  step(`ACT Fibernet (added from the survey) shows its address in ISPs & Vendors: ${/Mysuru · 570001/.test(actRow) ? 'yes' : 'NO'}`);
  expect(/Mysuru · 570001/.test(actRow), 'Address entered in the survey New ISP form not saved');
  await shot(P, 'vendors-used-in');
  // Open an ISP: its sites, surveys, monthly cost and what we owe it
  await P.getByRole('cell', { name: /^Reliance Jio/ }).first().click();
  const vd = drawer(P);
  await vd.getByText('At a glance').waitFor();
  await vd.getByRole('cell', { name: /Yesvantpur Station/ }).first().waitFor();
  const vtxt = (await vd.innerText()).replace(/\s+/g, ' ');
  step(`ISP view (Reliance Jio): ${(vtxt.match(/LIVE LINKS \d+|Live links \d+/i) || ['?'])[0]}; Yesvantpur listed; surveys and payments shown: ${/Surveys \(/i.test(vtxt) && /Payments to Reliance Jio/i.test(vtxt) ? 'yes' : 'NO'}`);
  expect(/Surveys \(/i.test(vtxt) && /Payments to Reliance Jio/i.test(vtxt) && /We owe/i.test(vtxt), 'ISP view misses surveys / payments / payable');
  await shot(P, 'isp-overview');
  // Record Jio's own bill: checked against the cost expected for that period
  await vd.getByRole('button', { name: 'Record an ISP bill' }).click();
  await vd.getByLabel('Bill no. *').fill('JIO/2026/1001');
  const istToday = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  await vd.getByLabel('Period from *').fill(istToday);
  await vd.getByLabel('Period to *').fill(istToday);
  await vd.getByLabel('Amount before GST (₹) *').fill('8000');
  await waitToastGone(P);
  await vd.getByRole('button', { name: 'Record ISP bill' }).click();
  const billToast = await toast(P);
  step(`ISP bill recorded in the ISP view → ${billToast}`);
  expect(/Bill recorded — ₹10,000 less than the expected ₹18,000/.test(billToast), 'ISP bill not checked against the expected ₹18,000 (ISP OTC + 1st month)');
  await vd.getByText('JIO/2026/1001').waitFor();
  await P.keyboard.press('Escape'); await P.waitForTimeout(400);
  await nav(P, 'Clients & Orders');
  await P.getByRole('tab', { name: /Clients/ }).click();
  await P.getByRole('cell', { name: /RailTel Corporation/ }).click();
  const dc = drawer(P);
  await dc.getByText('Account').waitFor();
  const acc = (await dc.textContent()).match(/Billed(₹[\d,]+)Received(₹[\d,]+)Outstanding(₹[\d,]+)/) || [];
  step(`RailTel client view — billed ${acc[1]}, received ${acc[2]}, outstanding ${acc[3]}`);
  expect(acc[1], 'Client account totals not shown');
  await shot(P, 'client-railtel');
  await dc.getByRole('cell', { name: /ORD-/ }).first().click();
  await drawer(P).last().getByText('1 live').first().waitFor();
  const legend = await drawer(P).last().getByRole('img').first().getAttribute('aria-label');
  step(`Order tracker (3 sites): ${legend}`);
  await shot(P, 'order-tracker');
  await P.keyboard.press('Escape'); await P.waitForTimeout(400);

  await nav(P, 'Dashboard');
  await P.getByText('Needs attention').waitFor();
  await shot(P, 'dashboard-after-flow');
  await nav(P, '3 · Implementation');
  await P.getByRole('cell', { name: /Yesvantpur Station/ }).click();
  await drawer(P).getByRole('button', { name: /Site 360/ }).click();
  await P.getByText('Site 360 · start to end').waitFor();
  await P.waitForTimeout(800);
  await shot(P, 'site-360');
  const timelineCount = await P.locator('aside[role=dialog] ol li').count();
  step(`Site 360 opened; timeline entries: ${timelineCount}`);
  await P.keyboard.press('Escape'); await P.keyboard.press('Escape');
  await P.locator('#global-search').fill('RT-BLR-014');
  await P.getByText(/Yesvantpur Station \[RT-BLR-014\]/).first().waitFor().catch(() => problems.push('Search by client site ID found nothing'));
  step('Global search by RailTel site ID works');
  await P.keyboard.press('Escape');

  // Live Sites: every running link in one place
  await nav(P, 'Live Sites');
  const liveRowL = P.getByRole('row', { name: /Yesvantpur Station/ });
  await liveRowL.waitFor();
  const liveRow = (await liveRowL.innerText()).replace(/\s+/g, ' ');
  const liveTiles = (await P.locator('body').innerText()).replace(/\s+/g, ' ');
  step(`Live Sites row: ${liveRow.slice(0, 220)}`);
  expect(/JIO\/BLR\/ILL\/7781/.test(liveRow) && /Reliance Jio/.test(liveRow) && /Broadband · 100 Mbps/.test(liveRow), 'Live Sites row misses circuit / ISP / medium');
  expect(/₹15,000/.test(liveRow) && /margin ₹7,000/.test(liveRow), 'Live Sites row misses MRC / margin');
  expect(/Live links 1 /.test(liveTiles), 'Live links tile');
  await shot(P, 'live-sites');
  // The ISP name opens the ISP view
  await liveRowL.getByRole('button', { name: 'Reliance Jio' }).click();
  await drawer(P).getByText('At a glance').waitFor();
  step('Live Sites → click the ISP → its view opens');
  await P.keyboard.press('Escape'); await P.waitForTimeout(400);
  // Field engineer sees the live links but no money
  await M.reload(); await M.waitForTimeout(800);
  await nav(M, 'Live Sites');
  await M.getByRole('row', { name: /Yesvantpur Station/ }).waitFor();
  const feLive = (await M.locator('body').innerText());
  step(`Field engineer Live Sites shows no amounts: ${/₹/.test(feLive) ? 'NO (₹ shown)' : 'yes'}`);
  expect(!/₹/.test(feLive), 'Field engineer sees money on Live Sites');
  // Muthu logs the link down with Jio's docket, then restored
  await M.getByRole('row', { name: /Yesvantpur Station/ }).getByRole('cell').first().click();
  const md = drawer(M);
  await md.getByRole('button', { name: 'Log link down' }).click();
  await md.getByLabel('Reliance Jio docket no.').fill('JIO-55120');
  await md.getByLabel('Problem *').fill('No link at the booking office');
  await waitToastGone(M);
  await md.getByRole('button', { name: 'Log link down' }).click();
  step(`Muthu logged the link down → ${await toast(M)}`);
  await md.getByText(/Link down since/).waitFor();
  await P.reload(); await P.waitForTimeout(800);
  await P.getByRole('tab', { name: /Down now/ }).click();
  await P.getByRole('row', { name: /Yesvantpur Station/ }).waitFor();
  step('Admin Live Sites → "Down now" lists Yesvantpur');
  await shot(P, 'live-sites-down');
  await P.getByRole('tab', { name: /^Live/ }).click();
  await md.getByLabel('Cause / fix *').fill('Jio replaced the faulty SFP');
  await waitToastGone(M);
  await md.getByRole('button', { name: 'Mark restored' }).click();
  const restoredToast = await toast(M);
  step(`Muthu marked it restored → ${restoredToast}`);
  expect(/Link restored/.test(restoredToast), 'Restore failed');
  await M.keyboard.press('Escape');

  // Renew the contract, change the bandwidth / price, then disconnect the link
  await liveRowL.getByRole('cell').first().click();
  const sd = drawer(P);
  await sd.getByRole('button', { name: 'Change bandwidth / price' }).click();
  await sd.getByLabel('New bandwidth (Mbps) *').fill('200');
  await sd.getByLabel('New client MRC (₹) *').fill('25000');
  await sd.getByLabel('New Reliance Jio MRC (₹) *').fill('14000');
  await sd.getByLabel('Reason *').fill('Upgrade to 200 Mbps');
  await waitToastGone(P);
  await sd.getByRole('button', { name: 'Save change' }).click();
  const revToast = await toast(P);
  step(`Bandwidth / price change → ${revToast}`);
  expect(/Change saved — billed from cycle 2/.test(revToast), 'Change not saved');
  await sd.getByText(/100 Mbps → /).first().waitFor();
  await shot(P, 'site-change-history');
  await sd.getByText('Contract · renew or disconnect').waitFor();
  await sd.getByRole('button', { name: 'Renew contract' }).click();
  await sd.getByLabel('Extend by (months) *').fill('6');
  await sd.getByLabel('Renewal PO no.').fill('RTL/PO/2027/REN-7');
  await waitToastGone(P);
  await sd.getByRole('button', { name: 'Extend contract' }).click();
  const renewToast = await toast(P);
  step(`Contract renewed → ${renewToast}`);
  expect(/Contract extended to/.test(renewToast), 'Renew failed');
  await sd.getByText(/18 months/).first().waitFor();
  await sd.getByRole('button', { name: 'Disconnect site' }).click();
  await sd.getByLabel('Reason *').fill('Client closed the booking office');
  await shot(P, 'site-disconnect-form');
  P.once('dialog', (d) => d.accept());
  await waitToastGone(P);
  await sd.getByRole('button', { name: 'Disconnect & stop billing' }).click();
  const discToast = await toast(P);
  step(`Site disconnected → ${discToast}`);
  expect(/disconnected — billing stopped/.test(discToast), 'Disconnect failed');
  expect(!/credit note/.test(discToast), 'No pro-rata: the running month is not credited');
  await sd.getByText('Disconnected on', { exact: true }).waitFor();
  await P.keyboard.press('Escape'); await P.waitForTimeout(400);
  await P.getByRole('tab', { name: /Disconnected/ }).click();
  await P.getByRole('row', { name: /Yesvantpur Station/ }).waitFor();
  step('Yesvantpur now listed under Live Sites → Disconnected');
  await shot(P, 'live-sites-disconnected');
  // A credit note issued by hand on the (paid) first bill, e.g. for the outage
  await nav(P, '4 · Billing');
  await P.getByRole('tab', { name: /^Paid/ }).click();
  await P.getByRole('cell', { name: /Cycle 1 \+ OTC/ }).click();
  const bd = drawer(P);
  await bd.getByRole('button', { name: 'Issue credit note' }).click();
  await bd.getByLabel('Credit amount (₹, before GST) *').fill('1000');
  await bd.getByLabel('Reason *').fill('Link down on 05 Nov (docket JIO-55120)');
  await waitToastGone(P);
  await bd.getByRole('button', { name: 'Issue credit note' }).click();
  const cnToast = await toast(P);
  step(`Credit note issued by hand → ${cnToast}`);
  expect(/Credit note .*-CN\/.* issued/.test(cnToast), 'Credit note not issued');
  await drawer(P).getByText(/-CN\//).first().waitFor();
  const billTxt = (await drawer(P).innerText()).replace(/\s+/g, ' ');
  step(`First bill now has a credit note: ${(billTxt.match(/\w+-CN\/[\d-]+\/\d+/) || ['?'])[0]}; excess received shown: ${/Excess received/i.test(billTxt) ? 'yes' : 'NO'}`);
  expect(/Excess received/i.test(billTxt), 'Excess received not shown on a paid bill with a credit');
  await shot(P, 'bill-credit-note');
  await P.keyboard.press('Escape'); await P.waitForTimeout(400);
  // Reconnect: billing restarts from today with a reconnection charge
  await nav(P, 'Live Sites');
  await P.getByRole('tab', { name: /Disconnected/ }).click();
  await P.getByRole('row', { name: /Yesvantpur Station/ }).getByRole('cell').first().click();
  const rd = drawer(P);
  await rd.getByRole('button', { name: 'Reconnect site' }).click();
  await rd.getByLabel('Reason *').fill('Client reopened the booking office');
  await rd.getByLabel('Reconnection charge to client (₹)').fill('1000');
  await waitToastGone(P);
  await rd.getByRole('button', { name: 'Reconnect & restart billing' }).click();
  const recToast = await toast(P);
  step(`Site reconnected → ${recToast}`);
  expect(/reconnected — billing restarts/.test(recToast), 'Reconnect failed');
  await rd.getByText('Reconnected / billing from').waitFor();
  await shot(P, 'site-reconnected');
  await P.keyboard.press('Escape'); await P.waitForTimeout(400);

  /* ---------------- J. PLATFORM: suspend blocks company immediately ---------------- */
  await A.page.reload(); await A.page.waitForTimeout(600);
  A.page.once('dialog', (d) => d.accept());
  await A.page.getByRole('button', { name: 'Suspend' }).click();
  await A.page.waitForTimeout(800);
  await H.page.reload();
  await H.page.getByRole('button', { name: 'Sign in' }).or(H.page.getByText(/suspended/i)).first().waitFor({ timeout: 6000 }).catch(() => {});
  const signedOut = await H.page.getByRole('button', { name: 'Sign in' }).isVisible().catch(() => false);
  const banner = await H.page.getByText(/suspended/i).isVisible().catch(() => false);
  step(`After suspension, billing user page: ${signedOut ? 'sent to sign-in' : banner ? 'shows suspended message' : 'STILL ACCESSIBLE'}`);
  expect(signedOut || banner, 'Suspended company still usable');
  A.page.once('dialog', (d) => d.accept());
  await A.page.getByRole('button', { name: 'Activate' }).click();
  await A.page.waitForTimeout(800);

  // With live sync every open session of the suspended company was signed out at once (not only on reload).
  // Sign the admin and Muthu back in after re-activation.
  const adminOut = await P.getByRole('button', { name: 'Sign in' }).isVisible().catch(() => false);
  const muthuOut = await M.getByRole('button', { name: 'Sign in' }).isVisible().catch(() => false);
  step(`Suspension also signed out the open admin and Muthu sessions (live sync): ${adminOut && muthuOut ? 'yes' : `admin ${adminOut}, Muthu ${muthuOut}`}`);
  expect(adminOut && muthuOut, 'Open sessions were not signed out on suspension');
  await login(P, 'admin@tgt.local', 'Admin@NewPass1');
  await login(M, 'muthu@tgt.local', 'Muthu@NewPass1');

  // Platform admin edits the onboarded company (details + admin contact)
  await waitToastGone(A.page);
  await A.page.getByRole('button', { name: 'Edit TechGlora Telecom' }).click();
  const em = modal(A.page);
  const prefilled = await em.getByLabel('Admin email (sign-in) *').inputValue();
  await em.getByLabel('Address').fill('2nd Floor, Koramangala, Bengaluru 560034');
  await em.getByLabel('Contact phone').fill('9800000000');
  await em.getByLabel('Admin phone').fill('9811100000');
  await shot(A.page, 'platform-edit-company');
  await em.getByRole('button', { name: 'Save changes' }).click();
  const editMsg = await toast(A.page);
  await em.waitFor({ state: 'detached' });
  const rowText = await A.page.locator('tr', { hasText: 'TechGlora Telecom' }).first().textContent();
  step(`Platform admin edited the company (admin email pre-filled: ${prefilled}): ${editMsg}`);
  expect(prefilled === 'admin@tgt.local', 'Edit company did not pre-fill the admin email');
  expect(/Company updated/.test(editMsg), `Edit company save failed: ${editMsg}`);
  expect(/admin@tgt\.local/.test(rowText), 'Company row lost its admin after edit');

  // Live sync (Socket.io): admin has the order list open; Muthu logs an order in his own session → it appears without a reload
  await nav(P, 'Clients & Orders');
  await P.getByRole('tab', { name: /Orders/ }).click().catch(() => {});
  await P.getByText('RTL/SR/BLR/2026/118').first().waitFor();
  const created = await M.evaluate(async () => {
    const token = localStorage.getItem('ispflow_token');
    const h = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
    const clients = await (await fetch('/api/v1/admin/customers', { headers: h })).json();
    const r = await fetch('/api/v1/orders', { method: 'POST', headers: h, body: JSON.stringify({ customerId: clients.data[0].id, clientRef: 'LIVE-SYNC-1', sites: [{ siteName: 'Live sync site', address: 'Test address', bandwidthMbps: 10 }] }) });
    return r.status;
  });
  const appeared = await P.getByText('LIVE-SYNC-1').first().waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
  step(`Live sync: Muthu logged an order (${created}); admin's open list showed it without reload: ${appeared ? 'yes' : 'NO'}`);
  expect(created === 201 && appeared, 'Live sync did not update the open page');

  // Validation (Formik + Yup): bad values are stopped in the browser, each field says what is wrong, every input has a hint
  await nav(P, 'Clients & Orders');
  await P.getByRole('tab', { name: /Clients/ }).click().catch(() => {});
  await P.getByRole('button', { name: 'Add client' }).click();
  const vm = modal(P);
  const describedTotal = await vm.locator('input:not([type=checkbox]), select, textarea').count();
  const described = await vm.locator('input:not([type=checkbox])[aria-describedby], select[aria-describedby], textarea[aria-describedby]').count();
  await vm.getByLabel('Client name *').fill('X');
  await vm.getByLabel('GSTIN').fill('29ABC');
  await vm.getByLabel('Phone').fill('123');
  await vm.getByLabel('Email').fill('not-an-email');
  let posted = false;
  const watch = (r) => { if (r.url().includes('/admin/customers') && r.request().method() === 'POST') posted = true; };
  P.on('request', watch);
  await vm.getByRole('button', { name: 'Save' }).click();
  await vm.getByText('Please fix the highlighted fields.').waitFor();
  const msgs = await vm.locator('[id$="-err"]').allTextContents();
  await shot(P, 'validation-errors');
  P.off('request', watch);
  step(`Validation: ${msgs.length} field messages (${msgs.join(' | ')}); request sent: ${posted ? 'YES (wrong)' : 'no'}; hints on ${described}/${describedTotal} inputs`);
  expect(msgs.length === 4 && !posted, 'Invalid client form was not stopped in the browser');
  expect(described === describedTotal, 'Some inputs have no hint');
  await vm.getByLabel('Close').first().click().catch(() => P.keyboard.press('Escape'));

  // Mobile width check — dashboard, and the order paste screen a field engineer uses on the phone
  for (const [pg, label] of [[P, 'mobile-dashboard'], [M, 'mobile-muthu-orders']]) {
    await pg.setViewportSize({ width: 390, height: 844 });
    await pg.reload(); await pg.waitForTimeout(800);
    if (label === 'mobile-muthu-orders') { await M.goto(`${BASE}/?m=1#orders`); await M.getByRole('heading', { name: 'Clients & Orders' }).waitFor(); await M.waitForTimeout(900); }
    const overflow = await pg.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    await shot(pg, label);
    step(`Mobile (390px) ${label}: horizontal overflow ${overflow ? 'YES' : 'no'}`);
    expect(!overflow, `Horizontal overflow on ${label}`);
  }

  await browser.close();
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify({ steps: log, problems }, null, 2));
  console.log(`\nPROBLEMS (${problems.length}):\n${problems.join('\n') || 'none'}`);
};

run().catch(async (e) => {
  console.error('UAT FAILED at:', log[log.length - 1], '\n', e.message.split('\n').slice(0, 6).join('\n'));
  console.log(`\nPROBLEMS (${problems.length}):\n${problems.join('\n') || 'none'}`);
  process.exit(1);
});
