import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

// server/db.json được commit làm DB dự phòng, nên chỉ được chứa mẫu rỗng (không dữ liệu thật)
describe('server/db.json', () => {
  it('là mẫu rỗng, không chứa dữ liệu thật', () => {
    const file = path.resolve(__dirname, '../../server/db.json');
    const data = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown[]>;
    expect(Object.keys(data).sort()).toEqual(['comments', 'events', 'options', 'users', 'votes']);
    for (const rows of Object.values(data)) expect(rows).toEqual([]);
  });
});
