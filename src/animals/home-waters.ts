import { registerSpecies } from '../engine/index.ts';

// Animals of the Atlantic, the Caribbean and the Mediterranean, and the Pacific sergeant.
const side = { shape: 'side', water: 'salt', diet: 'meat' } as const;
registerSpecies({ ...side, id: 'caribshark', name: 'Caribbean reef shark', latin: 'Carcharhinus perezi', group: 'Sharks', cm: 220, temp: [22, 30], temper: 'predator', speed: .42, zone: [.25, .8], wave: .65 });
registerSpecies({ ...side, id: 'goliath', name: 'Atlantic goliath grouper', latin: 'Epinephelus itajara', group: 'Giants', cm: 190, temp: [21, 30], temper: 'predator', speed: .2, zone: [.1, .5], wave: .35 });
registerSpecies({ ...side, id: 'nassau', name: 'Nassau grouper', latin: 'Epinephelus striatus', group: 'Reef fish', cm: 60, temp: [22, 30], temper: 'predator', speed: .22, zone: [.08, .45], wave: .35 });
registerSpecies({ ...side, id: 'horseeye', name: 'Horse-eye jack', latin: 'Caranx latus', group: 'Schooling fish', cm: 60, temp: [20, 30], temper: 'predator', speed: .66, zone: [.35, .85], school: .88, wave: .42, mood: 'dart' });
registerSpecies({ ...side, id: 'barracuda', name: 'Great barracuda', latin: 'Sphyraena barracuda', group: 'Reef fish', cm: 110, temp: [20, 30], temper: 'predator', speed: .3, zone: [.5, .92], wave: .3 });
registerSpecies({ ...side, id: 'dusky', name: 'Dusky grouper', latin: 'Epinephelus marginatus', group: 'Reef fish', cm: 80, temp: [13, 27], temper: 'predator', speed: .2, zone: [.06, .4], wave: .35 });
registerSpecies({ ...side, id: 'salema', name: 'Salema', latin: 'Sarpa salpa', group: 'Schooling fish', cm: 30, temp: [13, 27], diet: 'plants', temper: 'calm', speed: .45, zone: [.08, .5], school: .85, wave: .45 });
registerSpecies({ ...side, id: 'medchromis', name: 'Mediterranean damselfish', latin: 'Chromis chromis', group: 'Schooling fish', cm: 12, temp: [13, 27], temper: 'calm', speed: .3, zone: [.2, .8], school: .6, wave: .4 });
registerSpecies({ ...side, id: 'sergeantpac', name: 'Indo-Pacific sergeant', latin: 'Abudefduf vaigiensis', group: 'Reef fish', cm: 17, temp: [21, 30], temper: 'calm', speed: .4, zone: [.25, .9], school: .5, wave: .4 });
