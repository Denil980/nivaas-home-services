#!/bin/bash
# Provisions the Nivaas production database, schema and catalog data.
#
# Creates a dedicated application role and database, applies the Drizzle
# schema, and loads the development catalog seed. Safe to re-run.
set -euo pipefail
cd /app

DB_NAME=nivaas_prod
DB_USER=nivaas_app
DB_PASSWORD=nivaas_app_pw_2026
LOCAL_URL="postgresql://postgres:postgres@127.0.0.1:5432/postgres"

echo "=== ensuring role and database ==="
PGPASSWORD=postgres psql -h 127.0.0.1 -U postgres -d postgres -v ON_ERROR_STOP=1 <<SQL
DO \$\$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '$DB_USER') THEN
    EXECUTE format('CREATE ROLE %I LOGIN PASSWORD %L', '$DB_USER', '$DB_PASSWORD');
  END IF;
END
\$\$;
SQL

if ! PGPASSWORD=postgres psql -h 127.0.0.1 -U postgres -d postgres -tA \
  -c "SELECT 1 FROM pg_database WHERE datname = '$DB_NAME'" | grep -q 1; then
  PGPASSWORD=postgres psql -h 127.0.0.1 -U postgres -d postgres -v ON_ERROR_STOP=1 \
    -c "CREATE DATABASE $DB_NAME OWNER $DB_USER"
fi

# The bridge client speaks MD5 authentication, so the role must store an MD5
# verifier rather than a SCRAM one.
PGPASSWORD=postgres psql -h 127.0.0.1 -U postgres -d postgres -v ON_ERROR_STOP=1 <<SQL
SET password_encryption = 'md5';
ALTER ROLE $DB_USER WITH PASSWORD '$DB_PASSWORD';
SQL

echo "=== applying schema ==="
export DATABASE_URL="postgresql://$DB_USER:$DB_PASSWORD@127.0.0.1:5432/$DB_NAME"
npx drizzle-kit push --force 2>&1 | tail -2

echo "=== seeding catalog ==="
npx tsx src/db/seed.ts 2>&1 | tail -9

echo "=== verification ==="
PGPASSWORD=$DB_PASSWORD psql -h 127.0.0.1 -U $DB_USER -d $DB_NAME -tA \
  -c "SELECT 'services=' || count(*) FROM services" \
  -c "SELECT 'categories=' || count(*) FROM service_categories" \
  -c "SELECT 'slots=' || count(*) FROM booking_slots"
