"use strict";

const rules = require('./darts_rules');

module.exports = function (app) {
  const history = [];
  let nextId = 1;
  let active = null;
  const hits = [];
  for (const type of ['S', 'D', 'T']) {
    for (let number = 1; number <= 20; number++) hits.push(type + number);
  }
  hits.push('S-BULL', 'D-BULL', 'MISS');

  function error(res, message, back, status = 400) {
    return res.status(status).render('input_error', { message, back });
  }

  function settingsFrom(body) {
    const game = body.game;
    const count = Number(body.count);
    if (!rules.games.includes(game) || !Number.isInteger(count) || count < 1 || count > 4) return null;
    const custom = ['BULL練習', 'ナンバー練習', '自由練習'].includes(game);
    const throws = custom ? Number(body.throws) : 24;
    const rounds = custom ? Math.ceil(throws / 3) : rules.is01(game) ? Number(body.rounds || rules.defaultRounds(game)) : rules.defaultRounds(game);
    const settings = {
      game, names: Array.from({ length: count }, (_, i) => String(body['name' + i] || '').trim() || 'Player ' + (i + 1)),
      rounds, throws, number: String(body.number || '20'),
      inRule: rules.is01(game) ? body.inRule : 'OPEN',
      outRule: rules.is01(game) ? body.outRule : 'OPEN',
      bull: game === "EAGLE'S EYE" ? 'SEPARATE' : rules.is01(game) ? body.bull : 'FAT'
    };
    return rules.validSettings(settings) ? settings : null;
  }

  function findMatch(id) {
    if (!/^\d+$/.test(id)) return undefined;
    return history.find(row => row.id === Number(id));
  }

  function saveMatch(match, state, note) {
    const record = { ...match, id: nextId++, note, result: state };
    history.unshift(record);
    if (history.length > 50) history.pop();
    return record;
  }

  function deleteMatch(match) {
    history.splice(history.indexOf(match), 1);
  }

  function apiMatch(body) {
    const settings = body.settings;
    if (!rules.validSettings(settings) || !Array.isArray(body.events) ||
        body.events.length > 1200 || (body.note !== undefined && typeof body.note !== 'string')) return null;
    const options = {
      game: settings.game, count: settings.names.length, rounds: settings.rounds,
      throws: settings.throws, number: settings.number, inRule: settings.inRule,
      outRule: settings.outRule, bull: settings.bull
    };
    for (let i = 0; i < settings.names.length; i++) options['name' + i] = settings.names[i];
    const normalized = settingsFrom(options);
    if (!normalized) return null;
    const events = [];
    for (const event of body.events) {
      if (!event || !Number.isInteger(event.player) || !Number.isInteger(event.round) ||
          !Number.isInteger(event.dart) || !hits.includes(event.hit)) return null;
      events.push({ player: event.player, round: event.round, dart: event.dart, hit: event.hit });
    }
    const result = rules.calculate(normalized, events);
    if (!result.finished || result.used !== events.length) return null;
    return saveMatch({ settings: normalized, events, date: new Date().toISOString() },
      result, (body.note || '').trim());
  }

  app.get('/darts', (req, res) => res.render('darts', { games: rules.games, active, count: history.length }));
  app.get('/darts/create', (req, res) => {
    const game = req.query.game;
    if (!rules.games.includes(game)) return error(res, 'ゲームを選択してください。', '/darts');
    res.render('darts_setup', { game, rounds: rules.defaultRounds(game), zero: rules.is01(game), custom: ['BULL練習', 'ナンバー練習', '自由練習'].includes(game) });
  });
  app.post('/darts/start', (req, res) => {
    const settings = settingsFrom(req.body);
    if (!settings) return error(res, '人数やルールを確認してください。CUT THROATは2人以上です。', '/darts');
    if (active && req.body.replace !== 'yes') return error(res, '進行中または未保存の試合があります。先に結果を保存するか、破棄してください。', '/darts');
    active = { settings, events: [], date: new Date().toISOString() };
    res.redirect('/darts/play');
  });
  app.get('/darts/play', (req, res) => {
    if (!active) return res.redirect('/darts');
    const state = rules.calculate(active.settings, active.events);
    res.render('darts_play', { match: active, state, hits, rules, saved: false });
  });
  app.post('/darts/throw', (req, res) => {
    if (!active) return res.redirect('/darts');
    const state = rules.calculate(active.settings, active.events);
    if (state.finished || !hits.includes(req.body.hit)) return error(res, '投球を記録できません。', '/darts/play');
    if (Number(req.body.version) !== active.events.length) return error(res, '表示が古くなっています。現在の記録を確認してください。', '/darts/play');
    active.events.push({ player: state.current, round: state.round, dart: state.dart, hit: req.body.hit });
    res.redirect('/darts/play');
  });
  app.post('/darts/correct', (req, res) => {
    if (!active) return res.redirect('/darts');
    const index = Number(req.body.index);
    if (!Number.isInteger(index) || !active.events[index] || !hits.includes(req.body.hit)) return error(res, '訂正する投球を確認してください。', '/darts/play');
    if (Number(req.body.version) !== active.events.length) return error(res, '表示が古くなっています。', '/darts/play');
    const proposed = active.events.map(event => ({ ...event }));
    proposed[index].hit = req.body.hit;
    const state = rules.calculate(active.settings, proposed);
    if (state.used < proposed.length && req.body.confirm !== 'yes') {
      return res.render('darts_confirm', { index, hit: req.body.hit, version: active.events.length, removed: proposed.length - state.used });
    }
    active.events = proposed.slice(0, state.used);
    res.redirect('/darts/play');
  });
  app.post('/darts/undo', (req, res) => {
    if (active && Number(req.body.version) === active.events.length) active.events.pop();
    res.redirect('/darts/play');
  });
  app.post('/darts/discard', (req, res) => {
    active = null;
    res.redirect('/darts');
  });
  app.post('/darts/save', (req, res) => {
    if (!active) return res.redirect('/darts');
    const state = rules.calculate(active.settings, active.events);
    if (!state.finished) return error(res, 'ゲーム終了後に保存できます。', '/darts/play');
    const record = saveMatch(active, state, String(req.body.note || '').trim());
    active = null;
    res.redirect('/darts/' + record.id);
  });
  app.get('/darts/history', (req, res) => res.render('darts_history', { history }));
  app.get('/darts/:id', (req, res) => {
    const match = findMatch(req.params.id);
    if (!match) return error(res, '試合が見つかりません。', '/darts/history', 404);
    res.render('darts_play', { match, state: match.result, hits, rules, saved: true });
  });
  app.post('/darts/update/:id', (req, res) => {
    const match = findMatch(req.params.id);
    if (!match) return error(res, '試合が見つかりません。', '/darts/history', 404);
    match.note = String(req.body.note || '').trim();
    res.redirect('/darts/' + match.id);
  });
  app.post('/darts/delete/:id', (req, res) => {
    const match = findMatch(req.params.id);
    if (!match) return error(res, '試合が見つかりません。', '/darts/history', 404);
    deleteMatch(match);
    res.redirect('/darts/history');
  });


  app.get('/api/darts', (req, res) => res.send(history));

  app.get('/api/darts/:id', (req, res) => {
    const match = findMatch(req.params.id);
    if (!match) return res.status(404).send({ message: '試合が見つかりません。' });
    res.send(match);
  });

  app.post('/api/darts', (req, res) => {
    const record = apiMatch(req.body || {});
    if (!record) return res.status(400).send({ message: '設定と終了済みの投球記録を確認してください。' });
    res.status(201).send(record);
  });

  app.put('/api/darts/:id', (req, res) => {
    const match = findMatch(req.params.id);
    if (!match) return res.status(404).send({ message: '試合が見つかりません。' });
    if (!req.body || typeof req.body.note !== 'string') {
      return res.status(400).send({ message: '練習メモを文字列で指定してください。' });
    }
    match.note = req.body.note.trim();
    res.send(match);
  });

  app.delete('/api/darts/:id', (req, res) => {
    const match = findMatch(req.params.id);
    if (!match) return res.status(404).send({ message: '試合が見つかりません。' });
    deleteMatch(match);
    res.status(204).send();
  });
};
