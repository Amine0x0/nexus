import 'dotenv/config'
import { defineConfig } from 'prisma/config'

const svc = process.env.SERVICE
if (!svc) throw new Error('SERVICE not set')
const url = process.env[`${svc.toUpperCase()}_MIGRATE_URL`]
if (!url) throw new Error(`${svc.toUpperCase()}_MIGRATE_URL not set`)

export default defineConfig({
  schema: `schema/${svc}/schema.prisma`,       // relative to this file
  migrations: { path: `migrations/${svc}` },
  datasource: { url },                          // Prisma 7. Prisma 6: remove, use env() in schema
})
