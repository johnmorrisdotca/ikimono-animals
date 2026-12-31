import { registerSpecies } from '../engine/index.ts';

registerSpecies({ id: 'mextetra', name: 'Mexican tetra', latin: 'Astyanax mexicanus', group: 'Pond and river', cm: 9, water: 'fresh', temp: [20, 28], diet: 'both', temper: 'nippy', speed: 1.0, zone: [.15, .8], shape: 'side', school: .8, wave: .5 });
registerSpecies({ id: 'mayancichlid', name: 'Mayan cichlid', latin: 'Mayaheros urophthalmus', group: 'Pond and river', cm: 22, water: 'fresh', temp: [22, 33], diet: 'both', temper: 'fighter', speed: .4, zone: [.06, .5], shape: 'side', wave: .4 });
