// v1.1: progressão de fases na MESMA partida: cada chave colocada na porta → apagão → próxima fase.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeMatch, run } from './helpers.js';
import { BLACKOUT } from '../shared/config.js';

// leva o jogador até a porta de saída com N chaves "no bolso" e deposita
function depositN(m, n) {
  const p = m.players.get('p1');
  let k = 0;
  for (const key of m.keys) if (key.state === 'placed' && k < n) { key.state = 'carried'; key.by = 'p1'; k++; }
  const e = m.map.exit;
  m.debugPlacePlayer('p1', e.x, e.z + 1.2, e.level);
  m.pre = null;
  return m.interact('p1', { kind: 'exit' });
}

test('Fases: 1ª chave → apagão + FASE 2 (ela ouve); 2ª → FASE 3 (fareja); 3ª → saída abre', () => {
  const m = makeMatch(1, 'fases-1');
  m.creature.setState('patrol');
  assert.equal(m.phase, 1); assert.equal(m.phaseCfg.hearing, false);
  let r = depositN(m, 1);
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(m.phase, 2); assert.equal(m.phaseCfg.hearing, true); assert.equal(m.phaseCfg.smell, false);
  const ev = m.events.find(e => e.type === 'phase');
  assert.ok(ev, 'evento de fase emitido para todos');
  assert.equal(ev.phase, 2); assert.match(ev.card[0], /FASE 2 — ELA OUVE/);
  assert.equal(ev.blackout, BLACKOUT.seconds);
  assert.ok(m.pre && m.pre.blackout, 'apagão congela a partida');
  assert.equal(m.exitOpen, false);
  // durante o apagão ninguém se move
  const p = m.players.get('p1');
  assert.ok(m.applyInput('p1', { x: p.x + 0.3, z: p.z, yaw: 0, pitch: 0 }).ignored);
  m.events = [];
  run(m, BLACKOUT.seconds + 0.2);
  assert.equal(m.pre, null, 'apagão terminou');
  assert.ok(m.events.some(e => e.type === 'begin' && e.blackout), 'begin (fim do apagão)');
  r = depositN(m, 1);
  assert.equal(m.phase, 3); assert.equal(m.phaseCfg.smell, true);
  assert.ok(Number.isFinite(m.creature.nextSniffT), 'farejamento ligado na fase 3');
  assert.ok(m.events.some(e => e.type === 'phase' && e.phase === 3 && /ELA FAREJA/.test(e.card[0])));
  run(m, BLACKOUT.seconds + 0.2);
  m.events = [];
  r = depositN(m, 1);
  assert.equal(m.exitOpen, true, 'terceira chave abre a porta');
  assert.ok(!m.events.some(e => e.type === 'phase'), 'sem nova fase: é a fuga');
  assert.equal(m.pre, null, 'sem apagão na fuga');
});

test('Fases: colocar 2 chaves de uma vez pula direto para a FASE 3', () => {
  const m = makeMatch(1, 'fases-2');
  depositN(m, 2);
  assert.equal(m.phase, 3);
  assert.equal(m.deposited, 2);
});

test('Fases: os jogadores continuam conectados e na mesma partida (mesma semente/mapa)', () => {
  const m = makeMatch(1, 'fases-3', 3);
  const hash = m.map.hash;
  depositN(m, 1);
  run(m, BLACKOUT.seconds + 0.5);
  assert.equal(m.map.hash, hash);
  for (const p of m.players.values()) { assert.ok(p.connected); assert.ok(p.alive); }
  assert.equal(m.ended, false);
  assert.equal(m.fullState().phase, 2);
});
