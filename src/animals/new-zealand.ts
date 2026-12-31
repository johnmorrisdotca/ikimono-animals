import { registerSpecies } from '../engine/index.ts';

const GROUP = 'Cool water';
registerSpecies({ id: 'bluemaomao', name: 'Blue maomao', latin: 'Scorpis violacea', group: GROUP, cm: 30, water: 'salt', temp: [13, 24], diet: 'plankton', temper: 'calm', speed: .75, zone: [.25, .85], shape: 'side', school: 1, wave: .45 });
registerSpecies({ id: 'demoiselle', name: 'Two-spot demoiselle', latin: 'Chromis dispilus', group: GROUP, cm: 19, water: 'salt', temp: [13, 24], diet: 'plankton', temper: 'calm', speed: .7, zone: [.3, .9], shape: 'side', school: .8, wave: .45 });
registerSpecies({ id: 'pigfish', name: 'Red pigfish', latin: 'Bodianus unimaculatus', group: GROUP, cm: 40, water: 'salt', temp: [12, 23], diet: 'meat', temper: 'nippy', speed: .35, zone: [.05, .4], shape: 'side', wave: .35 });
registerSpecies({ id: 'shortray', name: 'Short-tail stingray', latin: 'Bathytoshia brevicaudata', group: 'Rays and turtles', cm: 135, water: 'salt', temp: [10, 25], diet: 'meat', temper: 'calm', speed: .22, zone: [.12, .6], shape: 'plan', belly: '#dcdcd4' });
