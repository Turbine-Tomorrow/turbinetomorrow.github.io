/* ==========================================================================
   Turbine Tomorrow — interactive forecast explorer (home page)

   Reads data/TurbineTomorrow_SampleData.xlsx in the browser and draws the
   chart, the accuracy table and the all-states list from it. To show new
   numbers, replace that workbook and keep its sheet and column names.
   ========================================================================== */
(function () {
  'use strict';

  var XLSX_URL = 'data/TurbineTomorrow_SampleData.xlsx';
  var ACTUAL_COLOR = '#0E2A47';

  var root = document.getElementById('forecast');
  if (!root) return;

  var $ = function (id) { return document.getElementById(id); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var data = null;
  var chart = null;
  var view = { stateId: null, range: 'medium', week: 1, off: new Set() };

  /* ---------------- workbook ---------------- */
  async function loadWorkbook(url) {
    var resp = await fetch(url);
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    var wb = XLSX.read(await resp.arrayBuffer(), { type: 'array' });

    function rows(name) {
      if (!wb.Sheets[name]) throw new Error('the "' + name + '" sheet is missing');
      return XLSX.utils.sheet_to_json(wb.Sheets[name], { defval: null, raw: true });
    }

    // stateId|modelId|lead -> rows in day order, where lead is "medium" or a week number
    var series = new Map();
    function add(r, lead, day) {
      var key = [r.StateID, r.ModelID, lead].join('|');
      if (!series.has(key)) series.set(key, []);
      series.get(key).push({
        day: Number(day), date: String(r.TargetDate), issued: r.IssueDate,
        actual: Number(r.ActualMW), forecast: Number(r.ForecastMW)
      });
    }
    rows('MediumRange_Forecast').forEach(function (r) { add(r, 'medium', r.LeadDay); });
    rows('Subseasonal_Forecast').forEach(function (r) { add(r, r.Week, r.DayIndex); });
    series.forEach(function (list) { list.sort(function (a, b) { return a.day - b.day; }); });

    return {
      states: rows('States').map(function (r) {
        return { id: String(r.StateID), name: String(r.State), capacity: Number(r.InstalledCapacityMW) };
      }),
      models: rows('Models').map(function (r) {
        return {
          id: String(r.ModelID), name: String(r.ModelName), category: String(r.Category),
          appliesTo: String(r.AppliesTo), color: '#' + String(r.ColorHex).replace('#', '')
        };
      }),
      series: series
    };
  }

  /* ---------------- lookups ---------------- */
  function modelsInRange() {
    var wanted = view.range === 'medium' ? 'Medium' : 'Subseasonal';
    return data.models.filter(function (m) { return m.appliesTo === 'Both' || m.appliesTo === wanted; });
  }
  function selectedModels() {
    return modelsInRange().filter(function (m) { return !view.off.has(m.id); });
  }
  function seriesFor(stateId, modelId) {
    var lead = view.range === 'medium' ? 'medium' : view.week;
    return data.series.get([stateId, modelId, lead].join('|')) || [];
  }
  function currentState() {
    return data.states.find(function (s) { return s.id === view.stateId; });
  }

  /* ---------------- formatting ---------------- */
  function mw(n) { return Math.round(n).toLocaleString('en-IN'); }
  function shortDate(iso) {
    return new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  }
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }
  function lineKey(color, dashed) {
    var key = el('span', 'fx-key' + (dashed ? ' is-dashed' : ''));
    key.style.color = color;
    key.setAttribute('aria-hidden', 'true');
    return key;
  }
  function isAI(m) { return m.category.indexOf('AI') === 0; }

  /* ---------------- controls ---------------- */
  function buildStateSelect() {
    data.states.forEach(function (s) {
      var opt = el('option', '', s.name);
      opt.value = s.id;
      $('fxState').appendChild(opt);
    });
    view.stateId = data.states[0].id;
  }

  function renderLeadTime() {
    var medium = view.range === 'medium';
    $('fxLeadFixed').hidden = !medium;
    $('fxWeeks').hidden = medium;
  }

  function renderModelToggles() {
    [['fxNwp', false], ['fxAi', true]].forEach(function (group) {
      var box = $(group[0]);
      box.textContent = '';
      modelsInRange().filter(function (m) { return isAI(m) === group[1]; }).forEach(function (m) {
        var label = el('label', 'fx-model');
        var input = el('input');
        input.type = 'checkbox';
        input.value = m.id;
        input.checked = !view.off.has(m.id);
        label.append(input, lineKey(m.color, isAI(m)), el('span', '', m.name));
        box.appendChild(label);
      });
    });
  }

  /* ---------------- chart ---------------- */
  // Vertical guide at the hovered day
  var crosshair = {
    id: 'crosshair',
    beforeDatasetsDraw: function (c) {
      var active = c.tooltip && c.tooltip.getActiveElements();
      if (!active || !active.length) return;
      var x = active[0].element.x;
      c.ctx.save();
      c.ctx.strokeStyle = '#9DB0C0';
      c.ctx.lineWidth = 1;
      c.ctx.beginPath();
      c.ctx.moveTo(x, c.chartArea.top);
      c.ctx.lineTo(x, c.chartArea.bottom);
      c.ctx.stroke();
      c.ctx.restore();
    }
  };

  function renderChart(reference, models) {
    var labels = reference.map(function (r) {
      return view.range === 'medium' ? ['Day ' + r.day, shortDate(r.date)] : shortDate(r.date);
    });
    var datasets = [{
      label: 'Actual', data: reference.map(function (r) { return r.actual; }),
      borderColor: ACTUAL_COLOR, backgroundColor: ACTUAL_COLOR,
      borderWidth: 3.5, pointRadius: 0, pointHoverRadius: 5, tension: 0.25, order: 0
    }].concat(models.map(function (m) {
      return {
        label: m.name, data: seriesFor(view.stateId, m.id).map(function (r) { return r.forecast; }),
        borderColor: m.color, backgroundColor: m.color,
        borderWidth: 2, borderDash: isAI(m) ? [6, 4] : [],
        pointRadius: 0, pointHoverRadius: 4, tension: 0.25, order: 1
      };
    }));

    if (chart) {
      chart.data.labels = labels;
      chart.data.datasets = datasets;
      chart.update(reduceMotion ? 'none' : undefined);
      return;
    }

    Chart.defaults.font.family = "Inter, sans-serif";
    Chart.defaults.font.size = 12;
    Chart.defaults.color = '#49607A';
    chart = new Chart($('fxChart'), {
      type: 'line',
      data: { labels: labels, datasets: datasets },
      plugins: [crosshair],
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: reduceMotion ? false : { duration: 350 },
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#FFFFFF', borderColor: '#9DB0C0', borderWidth: 1,
            titleColor: '#0E2A47', bodyColor: '#0E2A47', multiKeyBackground: '#FFFFFF',
            padding: 12, boxWidth: 10, boxHeight: 10, boxPadding: 5,
            callbacks: {
              title: function (items) { return [].concat(items[0].chart.data.labels[items[0].dataIndex]).join(', '); },
              label: function (item) { return item.dataset.label + ': ' + mw(item.parsed.y) + ' MW'; }
            }
          }
        },
        scales: {
          x: { grid: { display: false }, border: { color: '#DEE3E7' }, ticks: { maxRotation: 0, autoSkipPadding: 14 } },
          y: {
            grace: '8%', border: { display: false }, grid: { color: '#E9EDF0' },
            ticks: { maxTicksLimit: 6, callback: function (v) { return v.toLocaleString('en-IN'); } }
          }
        }
      }
    });
    // Redraw once the web font has arrived, so the axis labels use it too
    document.fonts.ready.then(function () { chart.update('none'); });
  }

  function renderLegend(models) {
    var box = $('fxLegend');
    box.textContent = '';
    var actual = el('span', 'is-actual');
    actual.append(lineKey(ACTUAL_COLOR, false), 'Actual');
    box.appendChild(actual);
    models.forEach(function (m) {
      var item = el('span');
      item.append(lineKey(m.color, isAI(m)), m.name);
      box.appendChild(item);
    });
  }

  /* ---------------- accuracy + data tables ---------------- */
  function score(rows) {
    var abs = 0, sq = 0, pct = 0, pctN = 0;
    rows.forEach(function (r) {
      var err = r.forecast - r.actual;
      abs += Math.abs(err);
      sq += err * err;
      if (r.actual > 0) { pct += Math.abs(err) / r.actual; pctN++; }
    });
    return { mae: abs / rows.length, rmse: Math.sqrt(sq / rows.length), mape: pctN ? pct / pctN * 100 : 0 };
  }

  function renderAccuracy(models) {
    var body = $('fxAccuracy');
    body.textContent = '';
    $('fxAccuracyWrap').hidden = !models.length;
    $('fxNoModels').hidden = models.length > 0;

    var small = currentState().capacity < 1000;
    var fmt = function (n) { return small ? n.toFixed(1) : mw(n); };

    models.map(function (m) { return { m: m, s: score(seriesFor(view.stateId, m.id)) }; })
      .sort(function (a, b) { return a.s.mae - b.s.mae; })
      .forEach(function (row, i) {
        var tr = el('tr');
        var name = el('th');
        name.scope = 'row';
        name.append(lineKey(row.m.color, isAI(row.m)), row.m.name);
        if (i === 0 && models.length > 1) name.append(el('span', 'fx-best', 'Closest'));
        tr.append(name, el('td', '', fmt(row.s.mae)), el('td', '', fmt(row.s.rmse)), el('td', '', row.s.mape.toFixed(1) + '%'));
        body.appendChild(tr);
      });
  }

  function renderNumbers(reference, models) {
    var head = $('fxNumbersHead');
    var body = $('fxNumbersBody');
    head.textContent = '';
    body.textContent = '';
    ['Date', 'Actual'].concat(models.map(function (m) { return m.name; })).forEach(function (t) {
      var th = el('th', '', t);
      th.scope = 'col';
      head.appendChild(th);
    });
    reference.forEach(function (r, i) {
      var tr = el('tr');
      var th = el('th', '', (view.range === 'medium' ? 'Day ' + r.day + ', ' : '') + shortDate(r.date));
      th.scope = 'row';
      tr.append(th, el('td', '', mw(r.actual)));
      models.forEach(function (m) { tr.append(el('td', '', mw(seriesFor(view.stateId, m.id)[i].forecast))); });
      body.appendChild(tr);
    });
  }

  /* ---------------- all states ---------------- */
  function renderStates(models) {
    var list = $('fxStates');
    var refModel = modelsInRange()[0].id;
    var total = 0, capacity = 0, date = '';
    list.textContent = '';

    data.states.forEach(function (s) {
      var last = seriesFor(s.id, refModel).slice(-1)[0];
      var share = last.actual / s.capacity * 100;
      total += last.actual;
      capacity += s.capacity;
      date = shortDate(last.date);

      var btn = el('button', 'fx-state');
      btn.type = 'button';
      btn.setAttribute('aria-pressed', String(s.id === view.stateId));

      var track = el('span', 'fx-track');
      var fill = el('span', 'fx-fill');
      fill.style.width = Math.min(100, share) + '%';
      track.appendChild(fill);
      if (models.length) {
        var mean = models.reduce(function (sum, m) { return sum + seriesFor(s.id, m.id).slice(-1)[0].forecast; }, 0) / models.length;
        var tick = el('span', 'fx-tick');
        tick.style.left = Math.min(100, mean / s.capacity * 100) + '%';
        track.appendChild(tick);
      }
      var fig = el('span', 'fx-state-figure');
      fig.append(el('strong', '', mw(last.actual)), ' of ' + mw(s.capacity) + ' MW');
      btn.append(el('span', 'fx-state-name', s.name), track, el('span', 'fx-state-share', share.toFixed(0) + '%'), fig);
      btn.addEventListener('click', function () {
        view.stateId = s.id;
        $('fxState').value = s.id;
        render();
        list.children[data.states.indexOf(s)].firstChild.focus({ preventScroll: true });
      });
      var li = el('li');
      li.appendChild(btn);
      list.appendChild(li);
    });

    $('fxStatesSummary').textContent = 'On ' + date + ', the ' + data.states.length + ' states together generated ' +
      mw(total) + ' MW from ' + mw(capacity) + ' MW installed. Select a state to chart it.';
  }

  /* ---------------- render everything ---------------- */
  function render() {
    var models = selectedModels();
    var reference = seriesFor(view.stateId, modelsInRange()[0].id);
    var s = currentState();

    $('fxTitle').textContent = s.name;
    $('fxSubtitle').textContent = view.range === 'medium'
      ? 'Average generation in MW, forecast issued ' + shortDate(reference[0].issued) + ' for the next 10 days'
      : 'Daily average generation in MW, as forecast ' + view.week + (view.week === 1 ? ' week' : ' weeks') + ' ahead';
    $('fxChart').setAttribute('aria-label', 'Line chart of actual and forecast wind generation for ' + s.name +
      '. The same values are in the table below the chart.');

    renderLegend(models);
    renderChart(reference, models);
    renderAccuracy(models);
    renderNumbers(reference, models);
    renderStates(models);
  }

  function wire() {
    $('fxState').addEventListener('change', function (e) { view.stateId = e.target.value; render(); });
    root.querySelectorAll('input[name="fxRange"]').forEach(function (input) {
      input.addEventListener('change', function () {
        view.range = input.value;
        renderLeadTime();
        renderModelToggles();
        render();
      });
    });
    root.querySelectorAll('input[name="fxWeek"]').forEach(function (input) {
      input.addEventListener('change', function () { view.week = Number(input.value); render(); });
    });
    $('fxModels').addEventListener('change', function (e) {
      if (e.target.checked) view.off.delete(e.target.value);
      else view.off.add(e.target.value);
      render();
    });
  }

  loadWorkbook(XLSX_URL).then(function (loaded) {
    data = loaded;
    buildStateSelect();
    // Browsers can restore old form choices on reload; start from the defaults instead
    root.querySelector('input[name="fxRange"][value="medium"]').checked = true;
    root.querySelector('input[name="fxWeek"][value="1"]').checked = true;
    renderLeadTime();
    renderModelToggles();
    $('fxStatus').hidden = true;
    $('fxApp').hidden = false;
    wire();
    render();
  }).catch(function (err) {
    $('fxStatus').textContent = location.protocol === 'file:'
      ? 'The forecast needs a web server to load its data. Run "python -m http.server 8000" in this folder and open http://localhost:8000.'
      : 'The forecast data could not be loaded (' + err.message + '). Try reloading the page.';
  });
})();
