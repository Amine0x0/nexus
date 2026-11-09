#!/usr/bin/env bash
set -euo pipefail
ROOT="$(git rev-parse --show-toplevel)"; cd "$ROOT"
set -a; . "$ROOT/.env"; set +a
export STUDIO_URL="postgresql://migrator:${MIGRATOR_PASSWORD}@127.0.0.1:${POSTGRES_PORT:-5432}/${POSTGRES_DB}"

python3 - <<'PY'
import re, pathlib
root = pathlib.Path('prisma/schema')
svcs = sorted(d.name for d in root.iterdir() if (d / 'schema.prisma').exists())
out = ['datasource db {\n  provider = "postgresql"\n  schemas  = [%s]\n}\n' % ', '.join('"%s"' % s for s in svcs)]
for s in svcs:
    t = (root / s / 'schema.prisma').read_text()
    t = re.sub(r'^(generator|datasource)\s+\w+\s*\{.*?^\}\s*', '', t, flags=re.S | re.M)
    def add(m):
        b = m.group(0)
        return b if '@@schema' in b else b[:-1].rstrip('\n') + '\n  @@schema("%s")\n}' % s
    t = re.sub(r'^(model|enum)\s+\w+\s*\{.*?^\}', add, t, flags=re.S | re.M)
    out.append('// ---- %s ----\n%s' % (s, t))
d = pathlib.Path('prisma/studio'); d.mkdir(exist_ok=True)
(d / 'schema.prisma').write_text('\n'.join(out))
print('schemas:', svcs)
PY

(exec 3<>/dev/tcp/127.0.0.1/"${POSTGRES_PORT:-5432}") 2>/dev/null || {
  echo "postgres not reachable on 127.0.0.1:${POSTGRES_PORT:-5432}"
  echo "enable dev override: COMPOSE_FILE=docker-compose.yml:docker-compose.dev.yml, then: docker compose up -d --force-recreate postgres"
  exit 1
}
npx --no-install prisma studio --config prisma/studio.config.ts --port 5555
