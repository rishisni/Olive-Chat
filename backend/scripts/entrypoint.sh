#!/bin/sh
# Ollive — Database Migration Script
# Runs Prisma migrations and starts the dev server

set -e

echo "🔄 Running database migrations..."
npx prisma migrate deploy

echo "✅ Migrations complete"
echo "🚀 Starting backend server..."

exec npm run dev
