"use strict";

module.exports = function (app) {
  const records = [];
  let nextId = 1;

  function text(value) {
    return typeof value === 'string' ? value.trim() : '';
  }

  function input(body) {
    const name = text(body.name);
    const menu = text(body.menu);
    const comment = text(body.comment);
    if (!name || !menu || ![1, 2, 3, 4, 5, '1', '2', '3', '4', '5'].includes(body.rating)) return null;
    if (body.comment !== undefined && typeof body.comment !== 'string') return null;
    return { name, menu, rating: Number(body.rating), comment };
  }

  function find(id) {
    return records.find(row => String(row.id) === id);
  }

  function list(query) {
    const search = text(query.search).toLowerCase();
    const rating = text(query.rating);
    const sort = text(query.sort);
    const data = records.filter(row =>
      (!search || row.name.toLowerCase().includes(search) || row.menu.toLowerCase().includes(search)) &&
      (!rating || String(row.rating) === rating));
    if (sort === 'high') data.sort((a, b) => b.rating - a.rating || a.id - b.id);
    if (sort === 'low') data.sort((a, b) => a.rating - b.rating || a.id - b.id);
    return data;
  }

  function create(data) {
    const record = { id: nextId++, ...data };
    records.push(record);
    return record;
  }

  function update(record, data) {
    Object.assign(record, data);
    return record;
  }

  function remove(record) {
    records.splice(records.indexOf(record), 1);
  }

  function notFound(res) {
    return res.status(404).render('input_error', {
      message: '訪問記録が見つかりません。', back: '/ramen'
    });
  }

  function form(res, data, message = '') {
    return res.status(message ? 400 : 200).render('ramen_form', { data, message });
  }

  function save(req, res, record) {
    const data = input(req.body || {});
    if (!data) {
      return form(res, {
        id: record ? record.id : undefined,
        name: text(req.body?.name),
        menu: text(req.body?.menu),
        rating: Number(req.body?.rating),
        comment: text(req.body?.comment)
      }, '店名・メニュー・1〜5の評価を入力してください。');
    }
    if (record) update(record, data);
    else create(data);
    res.redirect('/ramen');
  }

  app.get('/ramen', (req, res) => {
    res.render('ramen', {
      data: list(req.query),
      search: text(req.query.search),
      rating: text(req.query.rating),
      sort: text(req.query.sort)
    });
  });

  app.get('/ramen/create', (req, res) => form(res, {}));

  app.get('/ramen/edit/:id', (req, res) => {
    const record = find(req.params.id);
    if (!record) return notFound(res);
    form(res, record);
  });

  app.get('/ramen/delete/:id', (req, res) => {
    const record = find(req.params.id);
    if (!record) return notFound(res);
    res.render('ramen_confirm', { data: record });
  });

  app.get('/ramen/:id', (req, res) => {
    const record = find(req.params.id);
    if (!record) return notFound(res);
    res.render('ramen_detail', { data: record });
  });

  app.post('/ramen', (req, res) => save(req, res, null));

  app.post('/ramen/update/:id', (req, res) => {
    const record = find(req.params.id);
    if (!record) return notFound(res);
    save(req, res, record);
  });

  app.post('/ramen/delete/:id', (req, res) => {
    const record = find(req.params.id);
    if (!record) return notFound(res);
    remove(record);
    res.redirect('/ramen');
  });

  app.get('/api/ramen', (req, res) => res.send(list(req.query)));

  app.get('/api/ramen/:id', (req, res) => {
    const record = find(req.params.id);
    if (!record) return res.status(404).send({ message: '訪問記録が見つかりません。' });
    res.send(record);
  });

  app.post('/api/ramen', (req, res) => {
    const data = input(req.body || {});
    if (!data) return res.status(400).send({ message: '必須項目と評価を確認してください。' });
    res.status(201).send(create(data));
  });

  app.put('/api/ramen/:id', (req, res) => {
    const record = find(req.params.id);
    if (!record) return res.status(404).send({ message: '訪問記録が見つかりません。' });
    const data = input(req.body || {});
    if (!data) return res.status(400).send({ message: '必須項目と評価を確認してください。' });
    res.send(update(record, data));
  });

  app.delete('/api/ramen/:id', (req, res) => {
    const record = find(req.params.id);
    if (!record) return res.status(404).send({ message: '訪問記録が見つかりません。' });
    remove(record);
    res.status(204).send();
  });
};
