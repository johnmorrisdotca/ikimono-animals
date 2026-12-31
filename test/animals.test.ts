import * as THREE from 'three';
import { beforeAll, describe, expect, test } from 'vitest';
import { ANIMALS } from '../src/index.ts';
import { SPECIES, Tank } from '../src/three.ts';
import { PENDING, pictured, useFiles } from './files.ts';

beforeAll(useFiles);
/** Fast animals take their turns outside the swimming space, but come back. */
const WIDE = new THREE.Vector3(14, 4, 14);
const swim = async (id: string, seconds = 5, seed = 'a') => { const t = await Tank.open({ animals: { [id]: 3 }, seed }); for (let i = 0; i < seconds * 30; i++) t.update(1 / 30); return t; };
const places = (t: Tank) => t.shoals.flatMap(s => s.fish.flatMap(f => f.p.toArray()));

test('the list and the 3D animals are the same animals', () => { expect(ANIMALS.map(a => a.id).sort()).toEqual(Object.keys(SPECIES).sort()); });

describe('every animal loads, moves and stays in its water', () => {
  test.each(ANIMALS.map(a => a.id).filter(id => pictured(id) || !PENDING.has(id) || SPECIES[id].shape === 'body' || SPECIES[id].model))('%s', async id => {
    const t = await swim(id), b = new THREE.Box3(t.world.min.clone().sub(WIDE), t.world.max.clone().add(WIDE));
    expect(t.shoals[0].mesh.isObject3D).toBe(true);
    for (const f of t.shoals[0].fish) { expect(f.p.toArray().every(Number.isFinite)).toBe(true); expect(f.v.toArray().every(Number.isFinite)).toBe(true); expect(b.containsPoint(f.p)).toBe(true); }
    t.dispose();
  });
});

test('the same seed swims the same way, another seed another way', async () => {
  const a = places(await swim('clownfish')), b = places(await swim('clownfish')), c = places(await swim('clownfish', 5, 'b')); expect(b).toEqual(a); expect(c).not.toEqual(a);
});

test('a touch finds the animal and startles it, and empty water has none', async () => {
  const t = await swim('bluetang'), f = t.shoals[0].fish[0], from = f.p.clone().add(new THREE.Vector3(0, 0, 9)), at = new THREE.Ray(from, f.p.clone().sub(from).normalize());
  expect(t.touch(at)?.id).toBe('bluetang'); expect(t.shoals[0].fish.some(x => x.mood !== '')).toBe(true); expect(t.touch(new THREE.Ray(new THREE.Vector3(0, 900, 0), new THREE.Vector3(0, 1, 0)))).toBeNull();
});

test('food is eaten', async () => {
  const t = await swim('goldfish'); t.feed(t.shoals[0].fish[0].p); expect(t.world.food).toHaveLength(1); for (let i = 0; i < 900 && t.world.food.length; i++) t.update(1 / 30); expect(t.world.food).toHaveLength(0);
});

test('an unknown animal is refused by name', async () => { await expect(Tank.open({ animals: { unicorn: 1 } })).rejects.toThrow('unicorn'); await expect(Tank.open({ animals: { constructor: 1 } })).rejects.toThrow('constructor'); });

test('only the animals named here are drawn at more than one and a half times the longest on record', () => {
  const big = ANIMALS.filter(a => a.facts.longest && SPECIES[a.id].cm > a.facts.longest.value * 1.5).map(a => a.id); expect(big.sort()).toEqual([...WHOLE, ...LARGE].sort());
});
/** The figure on record leaves out part of what is drawn: legs, a tail, arms, or that it is a whole shoal. */
const WHOLE = ['shorecrab', 'sallycrab', 'decoratorcrab', 'peppermintshrimp', 'motoro', 'baitball'];
/** Drawn too large. This list may only get shorter. */
const LARGE = ['combjelly', 'goldenjelly', 'mbunagold', 'turbansnail', 'eelpout'];
