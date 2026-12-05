// Boot and the one loop: input is read every frame, the clock ticks once a second, and the
// renderer paints what is there. The game moves between three screens: title, play, over.
//
// ?seed=N fixes the board. ?shot=start|play|mid|end (with &seed=N) stages that scene instead of
// running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { createRandom } from './random.js';
import { GOAL_SCORE } from './config.js';
import { createGame, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './state.js';
import { createRenderer } from './render.js';
import { ACTION_CONFIRM, createInput } from './input.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const game = createGame(createRandom(seed));
const renderer = createRenderer(document);
const sound = createSound();

function runShot(name) {
  const screen = stageShot(name, game);
  game.state.screen = screen;
  let painted = 0;
  function paint() {
    renderer.draw(game.state);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(game, renderer, (kind) => {
    if (kind === 'pick') sound.pick();
    else if (kind === 'submit') {
      if (game.state.messageKind === 'good') sound.good(game.state.chain);
      else if (game.state.messageKind === 'bad') sound.bad();
    }
  });
  let lastTick = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      if (game.state.screen === SCREEN_TITLE) {
        game.startRound();
      } else if (game.state.screen === SCREEN_OVER) {
        game.resetRound();
      }
    }
    if (game.state.screen === SCREEN_PLAY && now - lastTick >= 1000) {
      lastTick = now;
      game.tick();
      if (game.state.screen === SCREEN_OVER && game.state.score >= GOAL_SCORE) sound.win();
    }
    renderer.draw(game.state);
  }

  renderer.draw(game.state);
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
