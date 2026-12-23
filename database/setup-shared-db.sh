#!/usr/bin/env bash
# Creates Camagru's schema, login and demo data in an existing Supabase
# project that another app already uses. Needs psql.
#
#   database/setup-shared-db.sh path/to/admin.env
#
# admin.env holds that project's DB_HOST, DB_PORT, DB_USER, DB_PASSWORD and
# DB_NAME (Session pooler). The new login goes to backend/.env.render, which
# git ignores; copy its values to Render, then delete it.
# Only adds things, and never seeds over existing data. If it is interrupted
# after saving backend/.env.render, run it again to continue.
set -euo pipefail

admin_env=${1:?usage: database/setup-shared-db.sh path/to/admin.env}
root=$(cd "$(dirname "$0")/.." && pwd)
out="$root/backend/.env.render"

[ -f "$admin_env" ] || { echo "Not found: $admin_env" >&2; exit 1; }

read_env() {
  sed -n "s/^[[:space:]]*$1[[:space:]]*=[[:space:]]*//p" "$admin_env" | tail -1 | tr -d '\r' |
    sed -E "s/[[:space:]]+$//; s/^'(.*)'$/\1/; s/^\"(.*)\"$/\1/"
}

resuming=
[ ! -e "$out" ] || { resuming=1; admin_env=$out; echo "Continuing with the login saved in $out"; }

host=$(read_env DB_HOST); port=$(read_env DB_PORT); name=$(read_env DB_NAME)
admin_user=$(read_env DB_USER); admin_password=$(read_env DB_PASSWORD)
export PGCONNECT_TIMEOUT=15 PGSSLMODE=${PGSSLMODE:-require}

# Supabase's pooler expects "<role>.<project ref>"
app_user=camagru_app
case "$admin_user" in *.*) app_user="camagru_app.${admin_user#*.}" ;; esac

if [ -n "$resuming" ]; then
  CAMAGRU_DB_PASSWORD=$admin_password
else
  CAMAGRU_DB_PASSWORD=$(openssl rand -hex 24)
  export CAMAGRU_DB_PASSWORD

  echo "Creating the camagru schema and login on $host..."
  PGPASSWORD=$admin_password psql -X -w -q -h "$host" -p "$port" -U "$admin_user" -d "$name" \
    -f "$root/database/create-app-role.sql"

  # Saved right away: the password is not stored anywhere else
  (umask 077; cat > "$out" <<EOF
DB_HOST=$host
DB_PORT=$port
DB_NAME=$name
DB_USER=$app_user
DB_PASSWORD=$CAMAGRU_DB_PASSWORD
EOF
)
fi

# The pooler can take a few seconds to accept a new login
for attempt in 1 2 3 4 5 6; do
  PGPASSWORD=$CAMAGRU_DB_PASSWORD psql -X -w -q -At -h "$host" -p "$port" -U "$app_user" -d "$name" -c '' 2>/dev/null && break
  [ "$attempt" = 6 ] || sleep 5
done

echo "Creating the tables and demo data..."
PGPASSWORD=$CAMAGRU_DB_PASSWORD psql -X -w -q -v ON_ERROR_STOP=1 -h "$host" -p "$port" -U "$app_user" -d "$name" \
  -o /dev/null -f "$root/database/init.sql" -f "$root/database/seed.sql"

PGPASSWORD=$CAMAGRU_DB_PASSWORD psql -X -w -q -At -h "$host" -p "$port" -U "$app_user" -d "$name" -c \
  "SELECT 'Done: ' || (SELECT count(*) FROM users) || ' users, ' || (SELECT count(*) FROM images) || ' photos, ' || (SELECT count(*) FROM likes) || ' likes, ' || (SELECT count(*) FROM comments) || ' comments'"
echo "Settings for Render saved in $out"
