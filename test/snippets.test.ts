import { expect, test } from 'vitest';
import { snippet } from '../demo/snippets.ts';

test('every tab has code for the chosen animal', () => { for (const kind of ['module', 'react', 'vue', 'svelte', 'angular', 'iframe']) expect(snippet(kind, 'manta', 480, 'ja'), kind).toContain('manta'); expect(snippet('iframe', 'manta', 480, 'ja')).toMatch(/embed\.html\?animal=manta&lang=ja" width="480" height="360"/); });
