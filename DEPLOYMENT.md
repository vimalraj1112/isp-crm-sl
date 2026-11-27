# Deploying ISP-Flow (Neon + Render + Vercel)

| Part | Where it runs | Folder |
| :--- | :--- | :--- |
| Database (PostgreSQL) | **Neon** (free; or Render PostgreSQL) | — |
| API (Node / Express / Socket.io) | **Render** Web Service | `Web/backend` |
| Web app (React / Vite) | **Vercel** | `Web/frontend` |

```
Browser ──► Vercel (React app) ──HTTPS + WebSocket──► Render (API) ──SSL──► Neon (PostgreSQL)
```

Do the steps **in this order**: database → API → web app → connect them.

---

## Step 1: Database on Neon

1. Sign in at https://neon.tech (you can use GitHub).
2. **Create project.** Name: `isp-flow`. Postgres version: 16 or newer. Region: **AWS Asia Pacific (Singapore)**, or the region closest to your Render region.
3. Neon creates a database for you (`neondb`). You can keep it.
4. On the project dashboard, click **Connect** and copy the **connection string**. It looks like this:
   ```
   postgresql://neondb_owner:xxxxx@ep-xxxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require
   ```
   Use the regular (pooled) one. Keep it secret; this is your `DATABASE_URL`.

You do not have to create tables. The API creates them itself when it starts.

> **Alternative: Render PostgreSQL.** In Render, choose **New → Postgres** and pick the same region as the API. Then use the **Internal Database URL** as `DATABASE_URL` and set `DB_SSL=false`. Note that the free Render database **expires after 30 days**, which is why Neon is recommended.

---

## Step 2: API on Render

1. Sign in at https://render.com with GitHub.
2. Click **New → Web Service** and pick the GitHub repo `vimalraj1112/isp-crm-sl`. If it is not listed, use "Configure account" to give Render access.
3. Settings:

   | Field | Value |
   | :--- | :--- |
   | Name | `isp-flow-api` (this becomes `https://isp-flow-api.onrender.com`) |
   | Region | **Singapore** (close to the database and to India) |
   | Branch | `main` |
   | Root Directory | `Web/backend` |
   | Runtime | Node |
   | Build Command | `npm ci` |
   | Start Command | `npm start` |
   | Instance type | Free (for testing) or Starter (for real use; see the limits below) |

4. **Environment Variables**: click "Add Environment Variable" for each one:

   | Key | Value |
   | :--- | :--- |
   | `NODE_ENV` | `production` |
   | `NODE_VERSION` | `24` |
   | `DATABASE_URL` | the Neon connection string from step 1 |
   | `DB_SSL` | `true` |
   | `JWT_SECRET` | a long random string (64+ characters; see below) |
   | `JWT_EXPIRES_IN` | `12h` |
   | `CLIENT_URL` | `http://localhost:2000` **for now** (you change it in step 4) |
   | `PLATFORM_OWNER_NAME` | `Platform Admin` |
   | `PLATFORM_OWNER_EMAIL` | your admin login email |
   | `PLATFORM_OWNER_PASSWORD` | a strong first password (you must change it at first login) |
   | `APP_TIMEZONE` | `Asia/Kolkata` |
   | `UPLOAD_DIR` | `uploads` |
   | `MAX_UPLOAD_MB` | `10` |
   | `BILLING_SCHEDULER_MINUTES` | `360` |
   | `LOG_LEVEL` | `info` |

   Do **not** set `PORT`. Render sets it automatically, and the app reads it.

   To make a `JWT_SECRET`, run this on your PC:
   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```

5. Under **Advanced**, set **Health Check Path** to `/api/v1/health`.
6. Click **Create Web Service** and watch the logs. On first start the API:
   * runs every database migration (creates all the tables),
   * creates the Platform Admin from `PLATFORM_OWNER_EMAIL` / `PLATFORM_OWNER_PASSWORD`,
   * prints `ISP-Flow API running …`.
7. Check that it works by opening:
   * `https://isp-flow-api.onrender.com/api/v1/health`, which should return a success JSON
   * `https://isp-flow-api.onrender.com/api/docs`, which shows the Swagger API docs

**Optional demo data:** in the Render service, open **Shell** (paid plans) and run `npm run seed:demo`. Or run it once from your PC with `DATABASE_URL` and `DB_SSL=true` in `Web/backend/.env`. It prints the demo logins.

---

## Step 3: Web app on Vercel

1. Sign in at https://vercel.com with GitHub.
2. Click **Add New → Project** and import `vimalraj1112/isp-crm-sl`.
3. Settings:

   | Field | Value |
   | :--- | :--- |
   | Framework Preset | Vite |
   | Root Directory | `Web/frontend` (click **Edit** and select it) |
   | Build Command | `npm run build` (default) |
   | Output Directory | `dist` (default) |
   | Install Command | `npm install` (default) |

4. **Environment Variables**:

   | Key | Value |
   | :--- | :--- |
   | `VITE_API_URL` | `https://isp-flow-api.onrender.com` (your Render URL, **no trailing slash**) |

5. Click **Deploy**. You get an address such as `https://isp-crm-sl.vercel.app`.

`Web/frontend/vercel.json` sends every route to `index.html`, so refreshing a page such as `/billing` does not return a 404.

> `VITE_API_URL` is built into the app when it is built. If you change it later, you must **redeploy** (Deployments → ⋯ → Redeploy).

---

## Step 4: Connect them (CORS)

The API only accepts requests from the web addresses listed in `CLIENT_URL`.

1. In Render, open `isp-flow-api` → **Environment**.
2. Set `CLIENT_URL` to your Vercel address, with **no trailing slash**:
   ```
   https://isp-crm-sl.vercel.app
   ```
   If you have more than one address (for example a custom domain), separate them with commas:
   ```
   https://isp-crm-sl.vercel.app,https://crm.yourcompany.com
   ```
3. Save. Render restarts the API.
4. Open the Vercel address, sign in with `PLATFORM_OWNER_EMAIL` / `PLATFORM_OWNER_PASSWORD`, and set a new password.

---

## Step 5: Automatic deploys

Both Render and Vercel watch the `main` branch. Every `git push` to `main` redeploys both:

```bash
git add .
git commit -m "your change"
git push
```

On Vercel, pushes to other branches make **preview** deployments with their own URLs. Those URLs are not in `CLIENT_URL`, so they cannot call the API unless you add them.

---

## Important limits on free plans

| Issue | What happens | Fix |
| :--- | :--- | :--- |
| **Render free service sleeps** after 15 minutes without traffic | The first request after that takes about 30–60 s. The billing scheduler (`setInterval`) does not run while the service sleeps. | Use the **Starter** plan for real use. |
| **Uploaded files are lost** (POs, invoices, photos) | Render's file system is temporary, so files in `uploads/` disappear on every deploy or restart. | Paid plan + **Disks**: add a disk with mount path `/opt/render/project/src/Web/backend/uploads` (or set `UPLOAD_DIR` to the mount path). Long term, move files to S3 or Cloudinary. |
| Free Render PostgreSQL | Expires after 30 days. | Use Neon (step 1) or a paid Render database. |
| Neon free plan | Compute pauses when idle, so the first query after a pause is slower. 0.5 GB storage. | Enough for testing. Upgrade when you have real data. |

---

## Troubleshooting

| Problem | Cause and fix |
| :--- | :--- |
| "Cannot reach the server" or a **CORS error** in the browser console | `CLIENT_URL` on Render does not exactly match the Vercel URL (check `https`, no trailing slash). Or `VITE_API_URL` is wrong or missing: fix it and **redeploy** Vercel. |
| Render log: `Missing required environment variables` | Add `DATABASE_URL` / `JWT_SECRET`. |
| Render log: `no pg_hba.conf entry … SSL off`, or `connection is insecure` | Set `DB_SSL=true`. |
| Render log: `self-signed certificate` | Already handled (`rejectUnauthorized: false`). Make sure `DB_SSL=true`. |
| Render log: `Set PLATFORM_OWNER_EMAIL and PLATFORM_OWNER_PASSWORD` | Add both variables. They are needed for the first boot. |
| Page refresh gives a 404 on Vercel | The root directory must be `Web/frontend` so that `vercel.json` is used. |
| Live updates do not appear | Check the browser console for socket errors. Usually `CLIENT_URL` is the cause. |
| Very slow first load | A Render free service waking up. See the limits above. |
