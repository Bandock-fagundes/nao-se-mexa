// v1.1: barra de detecção (medidor de suspeita por jogador, autoritativo no servidor).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeMatch, clearCorridor, run, stepPlayer, strafe } from './helpers.js';

const SEED = 'deteccao-1';
const setup = (dist, fl = true) => {
  const m = makeMatch(1, SEED);
  const c = clearCorridor(m, 1, 30);
  m.debugPlaceCreature(c.x0, c.z, c.L, Math.PI / 2);
  m.debugPlacePlayer('p1', c.x0 + dist, c.z, c.L);
  m.players.get('p1').flashlight = fl;
  return { m, c };
};

test('Detecção: um passinho só sobe um pouco a barra (não detecta)', () => {
  const { m } = setup(6);
  run(m, 0.25, (t, dt) => stepPlayer(m, 'p1', 0, 1.0, dt)); // um passo curto
  run(m, 0.6);
  const s = m.creature.susOf('p1').v;
  assert.ok(s > 0 && s < 0.5, 'subiu pouco: ' + s.toFixed(2));
  assert.equal(m.creature.state, 'hold');
});

test('Detecção: movimento contínuo enche a barra e só então ela percebe', () => {
  const { m } = setup(5);
  let firstAlertSus = null;
  run(m, 4, (t, dt) => { strafe(m, 'p1')(t, dt); if (firstAlertSus === null && ['alert', 'chase'].includes(m.creature.state)) firstAlertSus = m.creature.susOf('p1').v; });
  assert.ok(firstAlertSus !== null, 'percebeu');
  assert.ok(firstAlertSus >= 0.99, 'só com a barra cheia: ' + firstAlertSus);
});

test('Detecção: mais perto enche mais rápido que longe', () => {
  const near = setup(3), far = setup(9);
  run(near.m, 0.6, strafe(near.m, 'p1')); run(far.m, 0.6, strafe(far.m, 'p1'));
  assert.ok(near.m.creature.susOf('p1').v > far.m.creature.susOf('p1').v * 1.8, `${near.m.creature.susOf('p1').v} vs ${far.m.creature.susOf('p1').v}`);
});

test('Detecção: parado, a barra esvazia devagar', () => {
  const { m } = setup(7);
  run(m, 0.9, strafe(m, 'p1'));
  const a = m.creature.susOf('p1').v;
  assert.ok(a > 0.1 && a < 1, 'subiu: ' + a);
  run(m, 1.0); // dentro do tempo de espera: não cai
  const a2 = m.creature.susOf('p1').v; assert.ok(a2 >= a - 0.02, 'não caiu logo: ' + a2); // (o corpo ainda conta como "mexendo" por 0,3 s)
  run(m, 5);
  const b = m.creature.susOf('p1').v;
  assert.ok(b < a2 - 0.15, `esvaziou: ${a2.toFixed(2)} → ${b.toFixed(2)}`);
  assert.notEqual(m.creature.state, 'chase');
});

test('Detecção: atrás dela a barra não sobe (fora do campo de visão)', () => {
  const m = makeMatch(1, SEED);
  const c = clearCorridor(m, 1, 30);
  m.debugPlaceCreature(c.x0 + 8, c.z, c.L, Math.PI / 2); // olhando +x; jogador a -x
  m.debugPlacePlayer('p1', c.x0 + 4, c.z, c.L);
  run(m, 2, strafe(m, 'p1'));
  assert.equal(m.creature.susOf('p1').v, 0);
});
