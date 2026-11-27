# Browser walk-through automation

`uat.browser.js` clicks through the real app as Platform Admin → Company Admin → Muthu (field engineer: logs the RailTel order, adds sites, edits / deletes an order, surveys, delivers) → Billing → Finance,
saves screenshots, and lists any console errors or server failures. It never touches your normal database.

```bash
# 1. fresh test database + platform admin owner@uat.local / Owner@12345
bash Tracking/automation/reset-test-db.sh

# 2. test API on :5055 (test DB) and test app on :5174
cd Web/backend  && DATABASE_URL=postgres://postgres@localhost:5432/isp_flow_test PORT=5055 CLIENT_URL=http://localhost:5174 BILLING_SCHEDULER_MINUTES=0 node server.js
cd Web/frontend && API_TARGET=http://localhost:5055 npx vite --port 5174

# 3. run (needs Google Chrome installed)
mkdir -p /tmp/uat && cd /tmp/uat && npm i playwright-core@1.49.1
BASE=http://localhost:5174 node <repo>/Tracking/automation/uat.browser.js   # screenshots → ./shots; BASE = test app address
```
