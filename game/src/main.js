// Gobble Dash — boot the game.
// One job: find the canvas, size it, and start the loop.

import { GobbleDash, VIEW_W, VIEW_H } from './game.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const game = new GobbleDash(canvas);
game.run();
