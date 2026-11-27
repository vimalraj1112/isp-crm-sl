"/c/Program Files/PostgreSQL/18/bin/psql.exe" -U postgres -h localhost -w -d isp_flow_test -qc "DROP SCHEMA public CASCADE; CREATE SCHEMA public;" 2>/dev/null
cd "D:/TechGlora/Development/ISP-Flow/Web/backend" && DATABASE_URL=postgres://postgres@localhost:5432/isp_flow_test PLATFORM_OWNER_EMAIL=owner@uat.local PLATFORM_OWNER_PASSWORD=Owner@12345 node src/database/migrate.js | tail -1
