import 'dotenv/config'
import { defineConfig } from 'prisma/config'

export default defineConfig({
  schema: 'studio/schema.prisma',
  datasource: { url: process.env.STUDIO_URL! },
})
