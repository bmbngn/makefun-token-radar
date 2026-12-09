// Token Launch Radar (radar-2) dashboard: renders window.RADAR, written by main.ts from the
// sealed snapshot. The board, a filterable table, a per-protocol detail view with the model's
// own arithmetic and farm plan, a method panel that prints the peer multiples it used, and a
// Live view of token-bearing protocols at the market's own values. No fetch, no network.
(function () {
  var DATA = window.RADAR;
  var root = document.getElementById('board');
  var state = { q: '', category: 'all', chain: 'all', watch: false, tab: 'pre-token', sort: 'rank', dir: 1, selected: null };

  function fmtUsd(n) {
    if (n === null || n === undefined) return '—';
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + Math.round(n);
  }
  function fmtPct(n) { return n === null || n === undefined ? '—' : (n > 0 ? '+' : '') + (Math.round(n * 10) / 10) + '%'; }
  function fmtAge(d) {
    if (d === null || d === undefined) return 'unknown';
    if (d < 365) return d + 'd';
    return (Math.round((d / 365) * 10) / 10) + 'y';
  }
  function el(tag, attrs) {
    var node = document.createElement(tag);
    var kids = Array.prototype.slice.call(arguments, 2);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'text') node.textContent = attrs[k];
      else if (k === 'class') node.className = attrs[k];
      else if (k.indexOf('on') === 0 && typeof attrs[k] === 'function') node.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== null && attrs[k] !== undefined) node.setAttribute(k, attrs[k]);
    });
    kids.forEach(function (c) {
      if (c === null || c === undefined) return;
      if (Array.isArray(c)) c.forEach(function (x) { if (x) node.appendChild(x); });
      else node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return node;
  }

  function readHash() {
    // Shareable views: ?q=, ?category=, ?chain=, ?watch=1 and ?tab=live set the
    // filters from the URL, and #p/<slug> opens a protocol, #live the Live view.
    var params = new URLSearchParams(window.location.search);
    if (params.get('q')) state.q = params.get('q');
    if (params.get('category')) state.category = params.get('category');
    if (params.get('chain')) state.chain = params.get('chain');
    if (params.get('watch') === '1') state.watch = true;
    if (params.get('tab') === 'live') state.tab = 'live';
    var h = window.location.hash.replace(/^#/, '');
    if (!h) return;
    var parts = h.split('/');
    if (parts[0] === 'p' && parts[1]) state.selected = parts[1];
    if (parts[0] === 'live') state.tab = 'live';
  }
  function writeHash() {
    var h = state.selected ? '#p/' + state.selected : (state.tab === 'live' ? '#live' : '');
    if (h) window.history.replaceState(null, '', h);
    else window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }

  function filtered() {
    var q = state.q.trim().toLowerCase();
    return DATA.rows.filter(function (r) {
      if (state.watch && !r.watchlist) return false;
      if (state.category !== 'all' && (r.category || 'Uncategorized') !== state.category) return false;
      if (state.chain !== 'all' && r.chains.indexOf(state.chain) === -1) return false;
      if (!q) return true;
      return r.name.toLowerCase().indexOf(q) !== -1 || r.slug.indexOf(q) !== -1 ||
        (r.category || '').toLowerCase().indexOf(q) !== -1 ||
        r.chains.join(' ').toLowerCase().indexOf(q) !== -1;
    });
  }
  function sorted(list) {
    var key = state.sort, dir = state.dir;
    var val = {
      rank: function (r) { return r.rank; }, name: function (r) { return r.name.toLowerCase(); },
      tvl: function (r) { return r.tvl_usd; }, growth: function (r) { return r.change_7d === null ? -1e9 : r.change_7d; },
      age: function (r) { return r.age_days === null ? -1 : r.age_days; },
      implied: function (r) { return r.implied_value_usd; }, conf: function (r) { return r.confidence; }
    }[key];
    return list.slice().sort(function (a, b) { var d = val(a) < val(b) ? -1 : val(a) > val(b) ? 1 : 0; return d * dir; });
  }

  function header() {
    var totalImplied = DATA.rows.reduce(function (s, r) { return s + r.implied_value_usd; }, 0);
    return el('div', { class: 'top' },
      el('div', null,
        el('p', { class: 'kicker', text: 'Token Launch Radar · model ' + DATA.model_version }),
        el('h1', { text: 'Protocols that have not launched a token yet, ranked by what the launch could be worth' }),
        el('p', { class: 'lede' },
          'Every protocol in the sealed DefiLlama snapshot (', el('b', { text: String(DATA.scanned_size) }), ' protocols, as of ',
          el('b', { text: DATA.as_of }), ') was tested for a token. The ', el('b', { text: String(DATA.board_size) }),
          ' that record none — and are not a wrapped, staked or bridged product of one that trades — are ranked below by a peer-anchored implied value. All ',
          el('b', { text: String(DATA.watchlist_size) }), ' watchlist protocols are covered; ',
          el('b', { text: String(DATA.early_size) }), ' further rows sit below the house\u2019s $50M floor. Open any row for its arithmetic and its farm plan.'),
        el('div', { class: 'stats' },
          el('div', { class: 'stat' }, el('div', { class: 'v', text: String(DATA.board_size) }), el('div', { class: 'k', text: 'pre-token ranked' })),
          el('div', { class: 'stat' }, el('div', { class: 'v', text: fmtUsd(totalImplied) }), el('div', { class: 'k', text: 'combined implied value' })),
          el('div', { class: 'stat' }, el('div', { class: 'v', text: DATA.global_multiple + 'x' }), el('div', { class: 'k', text: 'global peer multiple' })),
          el('div', { class: 'stat' }, el('div', { class: 'v', text: String(DATA.live_size) }), el('div', { class: 'k', text: 'live tokens tracked' })))));
  }

  function methodPanel() {
    var m = DATA.model;
    var peers = DATA.peer_multiples.filter(function (p) { return !p.fallback; }).slice(0, 14).map(function (p) {
      return el('span', { class: 'peer' }, p.category + ' ', el('b', { text: p.multiple + 'x' }), ' · ' + p.peers + ' peers');
    });
    return el('section', { class: 'panel', 'aria-label': 'How the value is derived' },
      el('h2', { text: 'How each implied value is derived' }),
      el('p', { class: 'sub' },
        'No flat house multiple and no hand-picked names. A protocol is priced the way the market already prices its launched competitors: the median market-cap-to-TVL ratio of token-bearing protocols in its own category, taken from this snapshot, then adjusted for its 7-day TVL growth, how long it has run without a token, and how many chains it runs on. Categories with fewer than ' + m.peer_min_peers + ' launched peers use the global median of ' + DATA.global_multiple + 'x TVL. Confidence (0-100) grades the evidence behind a row — size, growth signal, known age — and never moves its rank.'),
      el('p', { class: 'formula', text: 'implied = TVL x peerMultiple(category) x growthMult x maturityMult x breadthMult\ngrowthMult = 1 + clamp(7d change, -60%, +120%) x 0.5 / 100 · maturity = 0.6 + min(age, 1095d)/1095 x 0.4 · breadth = 1 + 0.03 x (chains - 1, up to 8)' }),
      el('div', { class: 'peers' }, peers));
  }

  function controls() {
    var cats = Array.from(new Set(DATA.rows.map(function (r) { return r.category || 'Uncategorized'; }))).sort();
    var chains = Array.from(new Set(DATA.rows.reduce(function (a, r) { return a.concat(r.chains); }, []))).sort();
    var search = el('input', { type: 'search', placeholder: 'Search name, category or chain', value: state.q, 'aria-label': 'Search the board' });
    search.addEventListener('input', function () { state.q = search.value; render(); });
    var catSel = el('select', { 'aria-label': 'Filter by category' },
      [el('option', { value: 'all', text: 'All categories' })].concat(cats.map(function (c) {
        return el('option', { value: c, text: c, selected: c === state.category ? 'selected' : null });
      })));
    catSel.addEventListener('change', function () { state.category = catSel.value; render(); });
    var chainSel = el('select', { 'aria-label': 'Filter by chain' },
      [el('option', { value: 'all', text: 'All chains' })].concat(chains.map(function (c) {
        return el('option', { value: c, text: c, selected: c === state.chain ? 'selected' : null });
      })));
    chainSel.addEventListener('change', function () { state.chain = chainSel.value; render(); });
    var watchBox = el('input', { type: 'checkbox', id: 'watchonly' });
    if (state.watch) watchBox.setAttribute('checked', 'checked');
    watchBox.addEventListener('change', function () { state.watch = watchBox.checked; render(); });
    var pre = el('button', { type: 'button', 'aria-pressed': state.tab === 'pre-token' ? 'true' : 'false', text: 'Pre-token board', onclick: function () { state.tab = 'pre-token'; writeHash(); render(); } });
    var live = el('button', { type: 'button', 'aria-pressed': state.tab === 'live' ? 'true' : 'false', text: 'Live tokens', onclick: function () { state.tab = 'live'; writeHash(); render(); } });
    return el('div', { class: 'controls' },
      el('div', { class: 'tabs', role: 'group', 'aria-label': 'Board view' }, pre, live),
      el('div', { class: 'field' }, el('label', { text: 'Search' }), search),
      el('div', { class: 'field' }, el('label', { text: 'Category' }), catSel),
      el('div', { class: 'field' }, el('label', { text: 'Chain' }), chainSel),
      el('div', { class: 'field check' }, watchBox, el('label', { for: 'watchonly', text: 'Watchlist only' })));
  }

  function sortHeader(key, label, num) {
    return el('th', num ? { class: 'num' } : null,
      el('button', { type: 'button', onclick: function () {
        if (state.sort === key) state.dir = -state.dir; else { state.sort = key; state.dir = key === 'name' ? 1 : -1; }
        if (key === 'rank') state.dir = 1;
        render();
      }, text: label + (state.sort === key ? (state.dir < 0 ? ' ↓' : ' ↑') : '') }));
  }

  function boardTable() {
    var list = sorted(filtered());
    if (list.length === 0) {
      return el('div', { class: 'tablewrap' }, el('div', { class: 'empty' },
        el('h2', { text: 'No protocol matches that filter' }),
        el('p', { text: 'Clear the search or pick another category or chain to see the board again.' })));
    }
    var body = list.map(function (r) {
      return el('tr', { tabindex: '0', onclick: function () { openDetail(r.slug); },
        onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(r.slug); } } },
        el('td', { class: 'num', text: String(r.rank) }),
        el('td', null, el('span', { class: 'name', text: r.name }), r.watchlist ? el('span', { class: 'tag', text: 'watchlist' }) : null,
          el('div', { class: 'slug', text: r.slug })),
        el('td', { text: r.category || 'Uncategorized' }),
        el('td', { text: r.chains.slice(0, 3).join(', ') + (r.chains.length > 3 ? ' +' + (r.chains.length - 3) : '') }),
        el('td', { class: 'num', text: fmtUsd(r.tvl_usd) }),
        el('td', { class: 'num ' + (r.change_7d === null ? '' : r.change_7d >= 0 ? 'pos' : 'neg'), text: fmtPct(r.change_7d) }),
        el('td', { class: 'num', text: fmtAge(r.age_days) }),
        el('td', { class: 'num' }, el('span', { class: 'conf' }, el('i', { style: 'width:' + r.confidence + '%' })), String(r.confidence)),
        el('td', { class: 'num', text: fmtUsd(r.implied_value_usd) }));
    });
    return el('div', null,
      el('div', { class: 'tablewrap' }, el('table', null,
        el('thead', null, el('tr', null,
          sortHeader('rank', '#', true), sortHeader('name', 'Protocol'), el('th', { text: 'Category' }), el('th', { text: 'Chains' }),
          sortHeader('tvl', 'TVL', true), sortHeader('growth', '7d', true), sortHeader('age', 'Age', true),
          sortHeader('conf', 'Confidence', true), sortHeader('implied', 'Implied value', true))),
        el('tbody', null, body))),
      el('p', { class: 'count', text: 'Showing ' + list.length + ' of ' + DATA.rows.length + ' ranked protocols. Click a row for its model breakdown and farm plan.' }));
  }

  function liveTable() {
    var body = DATA.live.map(function (r) {
      return el('tr', null,
        el('td', null, el('span', { class: 'name', text: r.name }), el('div', { class: 'slug', text: r.slug })),
        el('td', { text: r.category || 'Uncategorized' }),
        el('td', { class: 'num', text: fmtUsd(r.tvl_usd) }),
        el('td', { class: 'num', text: fmtUsd(r.mcap_usd) }),
        el('td', { class: 'num', text: r.mcap_tvl === null ? '—' : r.mcap_tvl + 'x' }),
        el('td', { class: 'num ' + (r.change_7d === null ? '' : r.change_7d >= 0 ? 'pos' : 'neg'), text: fmtPct(r.change_7d) }));
    });
    return el('div', null,
      el('p', { class: 'count', text: 'These protocols already trade a token, so they are never ranked: the market has priced them. Their category medians are the peer multiples the pre-token board is priced with.' }),
      el('div', { class: 'tablewrap' }, el('table', null,
        el('thead', null, el('tr', null,
          el('th', { text: 'Protocol' }), el('th', { text: 'Category' }), el('th', { class: 'num', text: 'TVL' }),
          el('th', { class: 'num', text: 'Market cap' }), el('th', { class: 'num', text: 'MCap / TVL' }), el('th', { class: 'num', text: '7d' }))),
        el('tbody', null, body))));
  }

  var dialog = el('dialog', { class: 'detail', 'aria-labelledby': 'detail-title' });
  dialog.addEventListener('close', function () { state.selected = null; writeHash(); });
  function openDetail(slug) {
    var r = DATA.rows.filter(function (x) { return x.slug === slug; })[0];
    if (!r) return;
    state.selected = slug; writeHash();
    dialog.textContent = '';
    dialog.appendChild(el('button', { class: 'close', type: 'button', text: 'Close', onclick: function () { dialog.close(); } }));
    dialog.appendChild(el('h2', { id: 'detail-title', text: r.name }));
    dialog.appendChild(el('p', { class: 'meta', text: '#' + r.rank + ' of ' + DATA.rows.length + ' · ' + (r.category || 'Uncategorized') + ' · ' + r.chains.join(', ') + (r.watchlist ? ' · on the house watchlist' : ' · early row, below the $50M watchlist floor') }));
    dialog.appendChild(el('div', { class: 'grid' },
      el('div', { class: 'cell' }, el('div', { class: 'k', text: 'Implied value' }), el('div', { class: 'v', text: fmtUsd(r.implied_value_usd) })),
      el('div', { class: 'cell' }, el('div', { class: 'k', text: 'TVL' }), el('div', { class: 'v', text: fmtUsd(r.tvl_usd) })),
      el('div', { class: 'cell' }, el('div', { class: 'k', text: 'Peer multiple' }), el('div', { class: 'v', text: r.peer_multiple + 'x' })),
      el('div', { class: 'cell' }, el('div', { class: 'k', text: 'Confidence' }), el('div', { class: 'v', text: String(r.confidence) + ' / 100' })),
      el('div', { class: 'cell' }, el('div', { class: 'k', text: '7d TVL change' }), el('div', { class: 'v', text: fmtPct(r.change_7d) })),
      el('div', { class: 'cell' }, el('div', { class: 'k', text: 'Age without a token' }), el('div', { class: 'v', text: fmtAge(r.age_days) }))));
    dialog.appendChild(el('h3', { text: 'Why this value' }));
    dialog.appendChild(el('p', { class: 'why', text:
      fmtUsd(r.tvl_usd) + ' of TVL x ' + r.peer_multiple + ' (' + r.peer_source + ') x ' + r.growth_multiplier +
      ' for its 7-day growth x ' + r.maturity_multiplier + ' for ' + fmtAge(r.age_days) + ' without a token x ' +
      r.breadth_multiplier + ' for ' + r.chains.length + (r.chains.length === 1 ? ' chain' : ' chains') +
      ' = ' + fmtUsd(r.implied_value_usd) + '. Every input is a figure in the snapshot; the same function prices every row.' }));
    dialog.appendChild(el('h3', { text: 'Farm plan' }));
    dialog.appendChild(el('ol', null, r.farm_steps.map(function (s) { return el('li', { text: s }); })));
    if (!dialog.open) dialog.showModal();
  }

  function render() {
    root.textContent = '';
    var shell = el('div', { class: 'shell' }, header(), methodPanel(), controls(),
      state.tab === 'live' ? liveTable() : boardTable(),
      el('p', { class: 'foot', text: 'Source: ' + DATA.source + '. Implied values are a model\u2019s estimate of a launch valuation, not a price, a promise or advice; most pre-token protocols never launch, and a farm position can lose its capital. The board is regenerated from the snapshot by main.ts on every run, byte for byte.' }));
    root.appendChild(shell);
    root.appendChild(dialog);
    root.setAttribute('aria-busy', 'false');
    if (state.selected) openDetail(state.selected);
  }

  readHash();
  render();
})();
