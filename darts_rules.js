"use strict";

const games = ['301', '501', '701', '901', '1101', '1501', 'STANDARD CRICKET', 'CUT THROAT', 'COUNT-UP', 'CRICKET COUNT-UP', "EAGLE'S EYE", 'BULL練習', 'ナンバー練習', '自由練習'];
const targets = ['20', '19', '18', '17', '16', '15', 'BULL'];
const awardNames = ['LOW TON', 'HIGH TON', 'HAT TRICK', 'TON 80', 'THREE IN THE BLACK', 'THREE IN A BED', 'WHITE HORSE'];

function is01(game) {
  return games.slice(0, 6).includes(game);
}

function isCricket(game) {
  return game === 'STANDARD CRICKET' || game === 'CUT THROAT';
}

function defaultRounds(game) {
  if (is01(game)) return Number(game) <= 501 ? 10 : 20;
  return isCricket(game) ? 20 : 8;
}

function readHit(hit) {
  if (hit === 'MISS') return { target: 'MISS', marks: 0, points: 0 };
  if (hit === 'S-BULL' || hit === 'D-BULL') {
    return { target: 'BULL', marks: hit === 'D-BULL' ? 2 : 1, points: hit === 'D-BULL' ? 50 : 25 };
  }
  const match = /^([SDT])([1-9]|1[0-9]|20)$/.exec(hit);
  if (!match) return null;
  const marks = { S: 1, D: 2, T: 3 }[match[1]];
  return { target: match[2], marks, points: marks * Number(match[2]) };
}

function validSettings(settings) {
  return settings && games.includes(settings.game) &&
    Array.isArray(settings.names) && settings.names.length >= (settings.game === 'CUT THROAT' ? 2 : 1) &&
    settings.names.length <= 4 && settings.names.every(name => typeof name === 'string' && name.trim().length > 0 && name.length <= 60) &&
    Number.isInteger(settings.rounds) && settings.rounds >= 1 && settings.rounds <= 100 &&
    ['OPEN', 'DOUBLE', 'MASTER'].includes(settings.inRule) &&
    ['OPEN', 'DOUBLE', 'MASTER'].includes(settings.outRule) &&
    ['FAT', 'SEPARATE'].includes(settings.bull) &&
    /^[1-9]$|^1[0-9]$|^20$/.test(settings.number) &&
    Number.isInteger(settings.throws) && settings.throws >= 1 && settings.throws <= 300;
}

function matchesRule(hit, rule, bull) {
  if (rule === 'OPEN') return hit !== 'MISS';
  if (hit === 'D-BULL' || (hit === 'S-BULL' && bull === 'FAT')) return true;
  if (rule === 'MASTER') return hit === 'S-BULL' || /^[DT][0-9]/.test(hit);
  return /^D[0-9]/.test(hit);
}

function targetFor(settings, round) {
  if (settings.game === 'CRICKET COUNT-UP') return targets[round - 1] || 'CRICKET';
  if (settings.game === "EAGLE'S EYE" || settings.game === 'BULL練習') return 'BULL';
  if (settings.game === 'ナンバー練習') return settings.number;
  return 'ALL';
}

function throwLimit(settings, round) {
  if (['BULL練習', 'ナンバー練習', '自由練習'].includes(settings.game)) {
    return Math.min(3, settings.throws - (round - 1) * 3);
  }
  return 3;
}

function calculate(settings, events) {
  const zero = is01(settings.game);
  const cricket = isCricket(settings.game);
  const cut = settings.game === 'CUT THROAT';
  const players = settings.names.map(name => ({
    name, score: zero ? Number(settings.game) : 0, opened: settings.inRule === 'OPEN',
    marks: Object.fromEntries(targets.map(target => [target, 0])),
    turns: [], earned: 0, markTotal: 0
  }));
  let round = 1, current = 0, winner = -1, finished = false, used = 0;
  for (const event of events) {
    if (finished || event.player !== current || event.round !== round) break;
    const hit = readHit(event.hit);
    if (!hit) break;
    const player = players[current];
    let turn = player.turns[round - 1];
    if (!turn) {
      turn = { hits: [], total: 0, cumulative: player.score, start: player.score, opened: player.opened, bust: false };
      player.turns[round - 1] = turn;
    }
    if (event.dart !== turn.hits.length) break;
    turn.hits.push({ hit: event.hit, index: used });
    used++;
    let endTurn = false;
    let points = hit.points;
    if (hit.target === 'BULL' && settings.bull === 'FAT' && settings.game !== "EAGLE'S EYE") points = 50;

    if (zero) {
      if (!player.opened && matchesRule(event.hit, settings.inRule, settings.bull)) player.opened = true;
      if (player.opened) {
        const remaining = player.score - points;
        const bust = remaining < 0 || (remaining === 1 && settings.outRule !== 'OPEN') ||
          (remaining === 0 && !matchesRule(event.hit, settings.outRule, settings.bull));
        if (bust) {
          player.score = turn.start;
          player.opened = turn.opened;
          turn.total = 0;
          turn.bust = true;
          endTurn = true;
        } else {
          player.score = remaining;
          turn.total += points;
          if (remaining === 0) { winner = current; finished = true; }
        }
      }
    } else if (cricket) {
      if (targets.includes(hit.target)) {
        const own = player.marks[hit.target];
        const closing = Math.min(3 - own, hit.marks);
        const excess = hit.marks - closing;
        const opponents = players.filter((other, index) => index !== current && other.marks[hit.target] < 3);
        player.marks[hit.target] += closing;
        const validExtra = opponents.length || players.length === 1 ? excess : 0;
        const value = validExtra * (hit.target === 'BULL' ? 25 : Number(hit.target));
        player.markTotal += closing + validExtra;
        if (cut) {
          for (const other of opponents) other.score += value;
          turn.total += value * opponents.length;
        } else {
          player.score += value;
          turn.total += value;
        }
        const completed = players.findIndex(candidate =>
          targets.every(target => candidate.marks[target] === 3) &&
          players.every(other => cut ? candidate.score <= other.score : candidate.score >= other.score));
        if (completed !== -1) {
          winner = completed;
          finished = true;
        }
      }
    } else {
      const target = targetFor(settings, round);
      if (target === 'ALL' || target === hit.target || (target === 'CRICKET' && targets.includes(hit.target))) {
        player.score += points;
        turn.total += points;
      }
    }
    turn.cumulative = player.score;
    if (finished) break;
    if (endTurn || turn.hits.length === throwLimit(settings, round)) {
      current++;
      if (current === players.length) { current = 0; round++; }
      if (round > settings.rounds) finished = true;
    }
  }
  const sorted = players.map((player, index) => ({ index, score: player.score }))
    .sort((a, b) => {
      if (a.index === winner) return -1;
      if (b.index === winner) return 1;
      return zero || cut ? a.score - b.score : b.score - a.score;
    });
  for (let i = 0; i < sorted.length; i++) {
    const tied = i > 0 && sorted[i].score === sorted[i - 1].score &&
      sorted[i - 1].index !== winner;
    players[sorted[i].index].rank = tied ? players[sorted[i - 1].index].rank : i + 1;
  }
  for (const player of players) {
    player.earned = player.turns.reduce((sum, turn) => sum + turn.total, 0);
    const hits = player.turns.flatMap(turn => turn.hits.map(event => event.hit));
    const numbers = Object.fromEntries(Array.from({ length: 20 }, (_, i) => [String(i + 1), 0]));
    let singleBull = 0, doubleBull = 0, doubles = 0, triples = 0;
    const awards = Object.fromEntries(awardNames.map(name => [name, 0]));
    for (const hit of hits) {
      if (hit === 'S-BULL') singleBull++;
      if (hit === 'D-BULL') doubleBull++;
      if (/^D[0-9]/.test(hit)) doubles++;
      if (/^T[0-9]/.test(hit)) triples++;
      const target = readHit(hit).target;
      if (target in numbers) numbers[target]++;
    }
    for (const turn of player.turns) {
      if (turn.bust) continue;
      const labels = turn.hits.map(event => event.hit);
      if (!cricket && turn.total >= 100 && turn.total <= 150) awards['LOW TON']++;
      if (!cricket && turn.total >= 151 && turn.total <= 180) awards['HIGH TON']++;
      if (labels.length !== 3) continue;
      if (labels.every(hit => hit.endsWith('BULL'))) awards['HAT TRICK']++;
      if (labels.every(hit => hit === 'T20')) awards['TON 80']++;
      if (labels.every(hit => hit === 'D-BULL')) awards['THREE IN THE BLACK']++;
      if (/^[DT][0-9]/.test(labels[0]) && labels.every(hit => hit === labels[0])) awards['THREE IN A BED']++;
      if (cricket && new Set(labels).size === 3 && labels.every(hit => /^T(1[5-9]|20)$/.test(hit))) awards['WHITE HORSE']++;
    }
    player.stats = { throws: hits.length, singleBull, doubleBull, doubles, triples, numbers, awards,
      ppd: hits.length ? player.earned / hits.length : 0,
      ppr: hits.length ? player.earned * 3 / hits.length : 0,
      mpr: hits.length ? player.markTotal * 3 / hits.length : 0,
      highest: Math.max(0, ...player.turns.map(turn => turn.total)) };
  }
  return { players, round, current, winner, finished, used, dart: finished ? 0 : (players[current].turns[round - 1]?.hits.length || 0) };
}

module.exports = { games, targets, awardNames, is01, isCricket, defaultRounds, readHit, validSettings, calculate, targetFor, throwLimit };
