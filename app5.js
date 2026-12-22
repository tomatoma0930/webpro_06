"use strict";

const express = require("express");
const app = express();

app.set('view engine', 'ejs');
app.set('views', __dirname + '/views');
app.use(express.urlencoded({ extended: true }));
app.use('/api', express.json());
app.get('/public/keiyo2_add.html', (req, res) => res.redirect('/public/keiyo2_new.html'));
app.use("/public", express.static(__dirname + "/public"));

app.get("/janken", (req, res) => {
  let hand = req.query.hand;
  let win = Number( req.query.win );
  let total = Number( req.query.total );
  console.log( {hand, win, total});
  const num = Math.floor( Math.random() * 3 + 1 );
  let cpu = '';
  let judgement = '';
  if( num==1 ) cpu = 'グー';
  else if( num==2 ) cpu = 'チョキ';
  else cpu = 'パー';
  // ここに勝敗の判定を入れる
  // 以下の数行は人間の勝ちの場合の処理なので，
  // 判定に沿ってあいこと負けの処理を追加する
  judgement = '勝ち';
  win += 1;
  total += 1;
  const display = {
    your: hand,
    cpu: cpu,
    judgement: judgement,
    win: win,
    total: total
  }
  res.render( 'janken', display );
});

// ラジオボタン版のじゃんけん。
app.get('/janken2', (req, res) => {
  const hands = ['グー', 'チョキ', 'パー'];
  const your = req.query.hand;
  let win = Number(req.query.win ?? 0);
  let total = Number(req.query.total ?? 0);
  if (!hands.includes(your) || !Number.isSafeInteger(win) ||
      !Number.isSafeInteger(total) || win < 0 || total < win ||
      total >= Number.MAX_SAFE_INTEGER) {
    return res.status(400).render('input_error', {
      message: '手と対戦回数を確認してください。', back: '/public/janken2.html'
    });
  }

  const cpu = hands[Math.floor(Math.random() * 3)];
  let judgement = '負け';
  if (your === cpu) {
    judgement = 'あいこ';
  } else if ((your === 'グー' && cpu === 'チョキ') ||
      (your === 'チョキ' && cpu === 'パー') ||
      (your === 'パー' && cpu === 'グー')) {
    judgement = '勝ち';
    win += 1;
  }
  total += 1;
  res.render('janken2', { your, cpu, judgement, win, total });
});

// 駅一覧のデータ。追加したデータはサーバー起動中に保持する。
const station = [
  { id: 1, code: 'JE01', name: '東京駅' },
  { id: 2, code: 'JE07', name: '舞浜駅' },
  { id: 3, code: 'JE12', name: '新習志野駅' },
  { id: 4, code: 'JE13', name: '幕張豊砂駅' },
  { id: 5, code: 'JE14', name: '海浜幕張駅' },
  { id: 6, code: 'JE05', name: '新浦安駅' }
];

function inputText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function stationInput(query) {
  const id = Number(inputText(query.id));
  const code = inputText(query.code);
  const name = inputText(query.name);
  if (!Number.isSafeInteger(id) || id <= 0 || !code || !name) return null;
  return { id, code, name };
}

app.get('/keiyo', (req, res) => {
  const template = req.query.view === 'table' ? 'db2' : 'db1';
  res.render(template, { data: station });
});

app.get('/keiyo_add', (req, res) => {
  const data = stationInput(req.query);
  const back = '/public/keiyo_add.html';
  if (!data || station.some(row => row.id === data.id)) {
    return res.status(400).render('input_error', {
      message: '未使用の正の整数ID、駅コード、駅名を入力してください。', back
    });
  }
  station.push(data);
  if (req.query.after === 'form') return res.redirect(back);
  res.render('db2', { data: station });
});

// 詳細用の駅データ。station とは別に管理する。
const station2 = [
  { id: 1, code: 'JE01', name: '東京駅', change: '総武本線、中央線、ほか', passengers: 403831, distance: 0 },
  { id: 2, code: 'JE02', name: '八丁堀駅', change: '日比谷線', passengers: 31071, distance: 1.2 },
  { id: 3, code: 'JE05', name: '新木場駅', change: '有楽町線、りんかい線', passengers: 67206, distance: 7.4 },
  { id: 4, code: 'JE07', name: '舞浜駅', change: '舞浜リゾートライン', passengers: 76156, distance: 12.7 },
  { id: 5, code: 'JE12', name: '新習志野駅', change: '', passengers: 11655, distance: 28.3 },
  { id: 6, code: 'JE17', name: '千葉みなと駅', change: '千葉都市モノレール', passengers: 16602, distance: 39.0 },
  { id: 7, code: 'JE18', name: '蘇我駅', change: '内房線、外房線', passengers: 31328, distance: 43.0 }
];

function station2Input(fields) {
  const code = inputText(fields.code);
  const name = inputText(fields.name);
  const change = inputText(fields.change);
  const passengerText = inputText(fields.passengers);
  const distanceText = inputText(fields.distance);
  const passengers = Number(passengerText);
  const distance = Number(distanceText);
  if (!code || !name || !passengerText || !Number.isSafeInteger(passengers) ||
      passengers < 0 || !distanceText || !Number.isFinite(distance) || distance < 0) {
    return null;
  }
  return { code, name, change, passengers, distance };
}

function station2Error(res, back) {
  return res.status(400).render('input_error', {
    message: '駅コード、駅名、0以上の乗車人数と距離を入力してください。指定するIDは未使用の正の整数にしてください。',
    back
  });
}

app.get('/keiyo2', (req, res) => {
  res.render('keiyo2', { data: station2 });
});

app.get('/keiyo2/create', (req, res) => {
  res.redirect('/public/keiyo2_new.html');
});

function findStation(req, res, next) {
  const number = Number(req.params.number);
  const station = station2[number];
  if (!/^\d+$/.test(req.params.number) || !station) {
    return res.status(404).render('input_error', {
      message: '指定された駅は見つかりません。', back: '/keiyo2'
    });
  }
  res.locals.number = number;
  res.locals.data = station;
  next();
}

app.get('/keiyo2/:number', findStation, (req, res) => {
  res.render('keiyo2_detail');
});

function addStation(res, fields, autoId) {
  const data = station2Input(fields);
  const givenId = inputText(fields.id);
  let id = Number(givenId);
  if (autoId && !givenId) {
    id = station2.length + 1;
    while (station2.some(row => row?.id === id)) id += 1;
  }
  if (!data || !Number.isSafeInteger(id) || id <= 0 ||
      station2.some(row => row?.id === id)) {
    return station2Error(res, '/keiyo2/create');
  }
  station2.push({ id, ...data });
  res.redirect('/keiyo2');
}

app.post('/keiyo2', (req, res) => addStation(res, req.body, true));
app.get('/keiyo2_add', (req, res) => addStation(res, req.query, false));

app.get('/keiyo2/edit/:number', findStation, (req, res) => {
  res.render('keiyo2_edit');
});

app.post('/keiyo2/update/:number', findStation, (req, res) => {
  const data = station2Input(req.body);
  const { number } = res.locals;
  if (!data) return station2Error(res, '/keiyo2/edit/' + number);
  Object.assign(station2[number], data);
  res.redirect('/keiyo2');
});

app.post('/keiyo2/delete/:number', findStation, (req, res) => {
  // Keep the URLs of the remaining stations valid.
  station2[res.locals.number] = null;
  res.redirect('/keiyo2');
});

// ポケモン図鑑の一覧・詳細表示用データ。
const pokemon = [
  { number: 1, name: 'フシギダネ', type: 'くさ・どく', category: 'たねポケモン', height: 0.7, weight: 6.9 },
  { number: 2, name: 'フシギソウ', type: 'くさ・どく', category: 'たねポケモン', height: 1.0, weight: 13.0 },
  { number: 3, name: 'フシギバナ', type: 'くさ・どく', category: 'たねポケモン', height: 2.0, weight: 100.0 },
  { number: 4, name: 'ヒトカゲ', type: 'ほのお', category: 'とかげポケモン', height: 0.6, weight: 8.5 },
  { number: 5, name: 'リザード', type: 'ほのお', category: 'かえんポケモン', height: 1.1, weight: 19.0 },
  { number: 6, name: 'リザードン', type: 'ほのお・ひこう', category: 'かえんポケモン', height: 1.7, weight: 90.5 },
  { number: 7, name: 'ゼニガメ', type: 'みず', category: 'かめのこポケモン', height: 0.5, weight: 9.0 },
  { number: 8, name: 'カメール', type: 'みず', category: 'かめポケモン', height: 1.0, weight: 22.5 },
  { number: 9, name: 'カメックス', type: 'みず', category: 'こうらポケモン', height: 1.6, weight: 85.5 }
];

app.get('/pokemon', (req, res) => {
  res.render('pokemon', { data: pokemon });
});

app.get('/pokemon/create', (req, res) => {
  res.redirect('/public/pokemon_add.html');
});

function pokemonByNumber(number) {
  if (!/^\d+$/.test(number)) return undefined;
  return pokemon.find(row => row.number === Number(number));
}

function findPokemon(req, res, next) {
  const detail = pokemonByNumber(req.params.number);
  if (!detail) {
    return res.status(404).render('input_error', {
      message: '指定されたポケモンは見つかりません。', back: '/pokemon'
    });
  }
  res.locals.data = detail;
  next();
}

app.get('/pokemon/:number', findPokemon, (req, res) => {
  res.render('pokemon_detail');
});

function pokemonNumber(value) {
  return typeof value === 'number' ? value : Number(inputText(value));
}

function pokemonInput(fields) {
  const name = inputText(fields.name);
  const type = inputText(fields.type);
  const category = inputText(fields.category);
  const height = pokemonNumber(fields.height);
  const weight = pokemonNumber(fields.weight);
  if (!name || !type || !category || !Number.isFinite(height) || height <= 0 ||
      !Number.isFinite(weight) || weight <= 0) return null;
  return { name, type, category, height, weight };
}

function newPokemon(fields) {
  const number = pokemonNumber(fields.number);
  const data = pokemonInput(fields);
  if (!Number.isSafeInteger(number) || number <= 0 || !data ||
      pokemon.some(row => row.number === number)) return null;
  const record = { number, ...data };
  pokemon.push(record);
  return record;
}

function addPokemon(res, fields) {
  if (!newPokemon(fields)) {
    return res.status(400).render('input_error', {
      message: '未登録の図鑑番号と、名前・タイプ・分類・正の高さと重さを入力してください。',
      back: '/pokemon/create'
    });
  }
  res.redirect('/pokemon');
}

app.post('/pokemon', (req, res) => addPokemon(res, req.body));
app.get('/pokemon_add', (req, res) => addPokemon(res, req.query));

app.get('/pokemon/edit/:number', findPokemon, (req, res) => {
  res.render('pokemon_edit');
});

app.post('/pokemon/update/:number', findPokemon, (req, res) => {
  const data = pokemonInput(req.body);
  const detail = res.locals.data;
  if (!data) {
    return res.status(400).render('input_error', {
      message: '名前・タイプ・分類・正の高さと重さを入力してください。',
      back: '/pokemon/edit/' + detail.number
    });
  }
  Object.assign(detail, data);
  res.redirect('/pokemon');
});

app.post('/pokemon/delete/:number', findPokemon, (req, res) => {
  pokemon.splice(pokemon.indexOf(res.locals.data), 1);
  res.redirect('/pokemon');
});

app.get('/api/pokemon', (req, res) => res.send(pokemon));

function findPokemonApi(req, res, next) {
  const detail = pokemonByNumber(req.params.id);
  if (!detail) return res.status(404).send({ message: '指定されたポケモンは見つかりません。' });
  res.locals.data = detail;
  next();
}

app.get('/api/pokemon/:id', findPokemonApi, (req, res) => res.send(res.locals.data));

app.post('/api/pokemon', (req, res) => {
  const record = newPokemon(req.body || {});
  if (!record) return res.status(400).send({ message: '図鑑番号の重複または入力内容を確認してください。' });
  res.status(201).send(record);
});

app.put('/api/pokemon/:id', findPokemonApi, (req, res) => {
  const detail = res.locals.data;
  const fields = req.body || {};
  const data = pokemonInput(fields);
  if (!data || (fields.number !== undefined && pokemonNumber(fields.number) !== detail.number)) {
    return res.status(400).send({ message: '入力内容を確認してください。図鑑番号は変更できません。' });
  }
  Object.assign(detail, data);
  res.send(detail);
});

app.delete('/api/pokemon/:id', findPokemonApi, (req, res) => {
  pokemon.splice(pokemon.indexOf(res.locals.data), 1);
  res.status(204).send();
});

const menu = '<p>'
  + '<a href="/public/index.html">トップ</a> '
  + '<a href="/omikuji1">おみくじ1</a> '
  + '<a href="/omikuji2">おみくじ2</a> '
  + '<a href="/omikuji3">おみくじ3</a> '
  + '<a href="/english">英語</a> '
  + '<a href="/france">フランス語</a> '
  + '<a href="/germany">ドイツ語</a> '
  + '<a href="/chohan">丁半博打</a> '
  + '<a href="/chinchiro">チンチロ</a>'
  + '</p>';

app.get('/omikuji1', (req, res) => {
  const num = Math.floor(Math.random() * 6 + 1);
  let luck = '';
  if (num === 1) luck = '大吉';
  else if (num === 2) luck = '中吉';
  else if (num === 3) luck = '小吉';
  else if (num === 4) luck = '吉';
  else if (num === 5) luck = '末吉';
  else if (num === 6) luck = '凶';

  res.send(menu + '<p>今日の運勢は' + luck + 'です</p>');
});

app.get('/omikuji2', (req, res) => {
  const num = Math.floor(Math.random() * 6 + 1);
  let luck = '';
  if (num === 1) luck = '大吉';
  else if (num === 2) luck = '中吉';
  else if (num === 3) luck = '小吉';
  else if (num === 4) luck = '吉';
  else if (num === 5) luck = '末吉';
  else if (num === 6) luck = '凶';

  res.render('omikuji2', { result: luck });
});

app.get('/english', (req, res) => {
  res.render('greeting', { message: 'Good Morning' });
});

app.get('/france', (req, res) => {
  res.render('greeting', { message: 'Bonjour' });
});

app.get('/germany', (req, res) => {
  res.render('greeting', { message: 'Guten Morgen' });
});

app.get('/omikuji3', (req, res) => {
  const num = Math.floor(Math.random() * 6 + 1);
  let luck = '';
  let comment = '';

  if (num === 1) {
    luck = '大吉';
    comment = '絶好調です！';
  } else if (num === 2) {
    luck = '中吉';
    comment = '落ち着いて取り組めば、よい結果につながります。';
  } else if (num === 3) {
    luck = '小吉';
    comment = '小さな一歩を大切にしましょう。';
  } else if (num === 4) {
    luck = '吉';
    comment = 'いつも通りの努力を続けましょう。';
  } else if (num === 5) {
    luck = '末吉';
    comment = '焦らずに待つと、チャンスが見えてきます。';
  } else if (num === 6) {
    luck = '凶';
    comment = '今日は慎重に。確認を忘れずに行いましょう。';
  }

  res.render('omikuji3', { result: luck, comment: comment });
});

app.get('/chohan', (req, res) => {
  const num1 = Math.floor(Math.random() * 6 + 1);
  const num2 = Math.floor(Math.random() * 6 + 1);
  const sum = num1 + num2;
  let result = '';
  if (sum % 2 === 0) result = '丁';
  else result = '半';

  res.render('chohan', { num1: num1, num2: num2, sum: sum, result: result });
});

app.get('/chinchiro', (req, res) => {
  const num1 = Math.floor(Math.random() * 6 + 1);
  const num2 = Math.floor(Math.random() * 6 + 1);
  const num3 = Math.floor(Math.random() * 6 + 1);
  const sum = num1 + num2 + num3;
  const different = num1 !== num2 && num2 !== num3 && num1 !== num3;
  let result = '役なし';

  if (num1 === 1 && num2 === 1 && num3 === 1) result = 'ピンゾロ';
  else if (num1 === num2 && num2 === num3) result = 'ゾロ目';
  else if (different && sum === 6) result = 'ヒフミ';
  else if (different && sum === 15) result = 'シゴロ';
  else if (num1 === num2) result = num3 + 'の目';
  else if (num1 === num3) result = num2 + 'の目';
  else if (num2 === num3) result = num1 + 'の目';

  res.render('chinchiro', { num1: num1, num2: num2, num3: num3, result: result });
});

require('./darts')(app);
require('./ramen')(app);

app.get('/', (req, res) => {
  res.redirect('/public/index.html');
});

const port = Number(process.env.PORT || 8080);
app.listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port));
