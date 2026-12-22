// Tạo file DB rỗng cho test E2E (không đụng server/db.json)
import fs from 'node:fs';
import path from 'node:path';

const file = path.resolve('test-results/e2e-db.json');
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(
  file,
  JSON.stringify({ events: [], options: [], votes: [], comments: [], users: [] }, null, 2)
);
console.log(`E2E DB reset: ${file}`);
