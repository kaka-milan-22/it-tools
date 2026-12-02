import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parse } from 'yaml';

it('locks every ProseMirror view instance at or above the HTML paste security fix', () => {
  const lock = parse(readFileSync('pnpm-lock.yaml', 'utf8'));
  const instances = Object.keys(lock.packages).filter(key => key.startsWith('prosemirror-view@'));
  expect(instances.length).toBeGreaterThan(0);
  for (const key of instances) {
    const match = /^prosemirror-view@(\d+)\.(\d+)\.(\d+)$/.exec(key);
    expect(match).toBeTruthy();
    const [major, minor, patch] = match!.slice(1).map(Number);
    expect(major > 1 || (major === 1 && (minor > 42 || (minor === 42 && patch >= 3)))).toBe(true);
  }
});
