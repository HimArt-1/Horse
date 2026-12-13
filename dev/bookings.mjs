import fs from 'node:fs';
import path from 'node:path';

// Synchronous read/check/rename is one critical section in the local Node server.
export function localBookings(dir, allow) {
  const file = path.join(dir, 'booth-bookings.json');
  const read = () => fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];
  function save(rows) {
    fs.writeFileSync(file + '.tmp', JSON.stringify(rows), { mode: 0o600 });
    fs.renameSync(file + '.tmp', file);
    return true;
  }
  return {
    allow,
    list(admin) {
      const rows = read();
      const active = rows.filter(row => !row.released);
      if (!admin) return active;
      return active.concat(rows.filter(row => row.released).sort((a,b) => b.released-a.released).slice(0,30));
    },
    reserve(record) {
      const rows = read();
      const same = rows.find(row => row.id === record.id);
      if (same) return !same.released && same.booth === record.booth && same.name === record.name && same.phone === record.phone;
      if (rows.some(row => row.booth === record.booth && !row.released)) return false;
      return save([record, ...rows]);
    },
    release(booth, id) {
      const rows = read();
      const row = rows.find(entry => entry.id === id && entry.booth === booth && !entry.released);
      if (!row) return false;
      row.released = Date.now();
      return save(rows);
    }
  };
}
