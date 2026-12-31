import { registerSpecies } from '../engine/index.ts';

const loch = { group: 'Pond and river', water: 'fresh', shape: 'side', diet: 'meat' } as const;
registerSpecies({ ...loch, id: 'browntrout', name: 'Brown trout', latin: 'Salmo trutta', cm: 46, temp: [2, 19], temper: 'nippy', speed: .6, zone: [.25, .92], wave: .6, school: .35, leap: .25, mood: 'dart' });
registerSpecies({ ...loch, id: 'pike', name: 'Northern pike', latin: 'Esox lucius', cm: 95, temp: [1, 23], temper: 'predator', speed: .2, zone: [.12, .55], wave: .5, mood: 'dart', most: 6 });
