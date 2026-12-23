-- Gives Camagru its own schema and login inside a shared Postgres project, so
-- it cannot read or change other apps' tables (Matcha also has users and
-- likes tables, in the public schema). Run by database/setup-shared-db.sh.
\set ON_ERROR_STOP on
\set app_password `printf %s "$CAMAGRU_DB_PASSWORD"`

BEGIN;
CREATE ROLE camagru_app LOGIN PASSWORD :'app_password';
GRANT camagru_app TO CURRENT_USER;
CREATE SCHEMA camagru AUTHORIZATION camagru_app;
-- The app's queries use bare table names; this points them at its own schema
ALTER ROLE camagru_app SET search_path = camagru;
COMMIT;
