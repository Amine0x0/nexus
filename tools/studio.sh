#!/usr/bin/env bash
set -euo pipefail
ROOT="$(git rev-parse --show-toplevel)"; cd "$ROOT"
set -a; . "$ROOT/.env"; set +a
export STUDIO_URL="postgresql://migrator:${MIGRATOR_PASSWORD}@localhost:${POSTGRES_PORT:-5432}/${POSTGRES_DB}"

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

npx --no-install prisma studio --config prisma/studio.config.ts
