import { describe, expect, it, vi } from 'vitest';
vi.mock('../services/db', () => ({ pool: {} }));
import { MIGRATIONS } from '../services/dbSetup';

// Supabase gives anyone holding the public key full access to a table without
// row level security, so every table we create has to turn it on.
describe('database tables', () => {
  it('all have row level security turned on', () => {
    const sql = MIGRATIONS.flatMap(m => m.statements).join('\n');
    const created = [...sql.matchAll(/CREATE TABLE IF NOT EXISTS (\w+)/g)].map(m => m[1]);
    const locked = new Set([...sql.matchAll(/ALTER TABLE (?:IF EXISTS )?(\w+)\s+ENABLE ROW LEVEL SECURITY/gi)].map(m => m[1]));
    const dropped = ['ai_content_profiles', 'bot_visits'];
    expect([...new Set(created)].filter(t => !locked.has(t) && !dropped.includes(t))).toEqual([]);
  });
});
