/* Painel Benfica: aba Entregas (17/12/2026).
   Mostra todas as entregas do ERP (WhatsApp e telefone): esperando entregador, na rua e entregues hoje.
   Dados do workflow 17 do n8n (POST /webhook/benfica-painel-entregas), com a mesma chave k do painel.
   Módulo independente: cria o botão da aba, a seção e o próprio estilo; o painel.js só troca as abas. */
(function () {
  'use strict';
  var API = 'https://prismen8n.prismeapp.com.br/webhook/benfica-painel-entregas';
  var LOJAS = { 1: 'Matriz', 4: 'Barreira' };
  var PRAZO = { espera: 30, rua: 180 };
  var ATUALIZA_MS = 60000;

  var P = (function () {
    var raw = (location.search + '&' + location.hash.slice(1)).replace(/\?/g, '&'), o = {};
    raw.split('&').forEach(function (kv) {
      if (!kv) return; var i = kv.indexOf('='); var k = i < 0 ? kv : kv.slice(0, i); var v = i < 0 ? '' : kv.slice(i + 1);
      try { k = decodeURIComponent(k); v = decodeURIComponent(v.replace(/\+/g, ' ')); } catch (e) {}
      if (k && !(k in o)) o[k] = v;
    });
    return o;
  })();

  var store = null; try { store = window.localStorage; store.getItem('x'); } catch (e) { store = null; }
  function lsGet(k, d) { if (!store) return d; try { var v = store.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function lsSet(k, v) { if (!store) return; try { store.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(s, r) { return (r || document).querySelector(s); }
  function hora(s) { return s ? String(s).slice(11, 16) : ''; }
  function fone(t) { t = String(t || '').replace(/\D/g, ''); if (t.length > 11 && t.slice(0, 2) === '55') t = t.slice(2); if (t.length === 11) return '(' + t.slice(0, 2) + ') ' + t.slice(2, 7) + '-' + t.slice(7); if (t.length === 10) return '(' + t.slice(0, 2) + ') ' + t.slice(2, 6) + '-' + t.slice(6); if (t.length === 9) return t.slice(0, 5) + '-' + t.slice(5); if (t.length === 8) return t.slice(0, 4) + '-' + t.slice(4); return t; }
  function dur(m) { m = Math.max(0, Math.round(Number(m) || 0)); if (m < 60) return m + ' min'; var h = Math.floor(m / 60), r = m % 60; return h + ' h' + (r ? ' ' + String(r).padStart(2, '0') : ''); }
  function cap(s) { return String(s || '').toLowerCase().replace(/(^|\s)\S/g, function (c) { return c.toUpperCase(); }); }

  var SVG = {
    moto: '<svg viewBox="0 0 24 24"><circle cx="5.5" cy="17.5" r="3"/><circle cx="18.5" cy="17.5" r="3"/><path d="M8.5 17.5h6l3-6h-4l-2-4H9"/><path d="M15 6h3l1 3"/></svg>',
    pin: '<svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    tel: '<svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
    zap: '<svg viewBox="0 0 24 24"><path d="M20 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20l1.2-4.2A8.5 8.5 0 1 1 20 11.5z"/></svg>',
    relogio: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    atualiza: '<svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>',
    caixa: '<svg viewBox="0 0 24 24"><path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/></svg>',
    ok: '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    lupa: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>'
  };

  var CSS = '' +
    '#entregas{background:var(--bg)}' +
    '.en-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:10px 12px;border-bottom:1px solid var(--borda);background:var(--card)}' +
    '.en-top .en-q{flex:1;min-width:150px;display:flex;align-items:center;gap:6px;height:32px;padding:0 10px;border-radius:var(--rb);background:var(--campo);border:1px solid var(--line)}' +
    '.en-top .en-q svg{width:15px;height:15px;color:var(--mut);flex:none}' +
    '.en-top .en-q input{flex:1;min-width:0;border:0;background:transparent;color:var(--txt);font:inherit;font-size:13px;outline:0}' +
    '.en-top .en-q:focus-within{border-color:var(--pri)}' +
    '.en-at{display:flex;align-items:center;gap:6px;color:var(--mut);font-size:12px;margin-left:auto;white-space:nowrap}' +
    '.en-at .ib svg{width:16px;height:16px}.en-at .ib.gira svg{animation:en-gira .8s linear infinite}' +
    '@keyframes en-gira{to{transform:rotate(360deg)}}' +
    '.en-res{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:10px 12px 0}' +
    '.en-st{background:var(--card);border:1px solid var(--borda);border-radius:var(--rb);padding:8px 10px;display:flex;flex-direction:column;gap:2px;cursor:pointer;text-align:left;transition:border-color .15s,box-shadow .15s}' +
    '.en-st:hover{border-color:var(--line2)}.en-st.on{border-color:var(--pri);box-shadow:0 0 0 2px var(--pri-s)}' +
    '.en-st b{font-size:20px;line-height:1.1;color:var(--tit);font-variant-numeric:tabular-nums}' +
    '.en-st span{font-size:11.5px;font-weight:700;color:var(--sub);text-transform:uppercase;letter-spacing:.02em}' +
    '.en-st i{font-style:normal;font-size:11.5px;font-weight:700;color:var(--mut)}.en-st i.al{color:var(--red)}' +
    '.en-cols{flex:1;min-height:0;overflow:auto;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:10px 12px 12px;align-content:start}' +
    '.en-col{min-width:0;display:flex;flex-direction:column;gap:8px}' +
    '.en-ch{display:flex;align-items:center;gap:6px;font-weight:800;font-size:12.5px;color:var(--tit);padding:2px 2px 0}' +
    '.en-ch .dot{width:8px;height:8px;border-radius:99px;flex:none}' +
    '.en-ch em{font-style:normal;color:var(--mut);font-weight:700}' +
    '.en-c{background:var(--card);border:1px solid var(--borda);border-radius:var(--r);padding:10px 11px;display:flex;flex-direction:column;gap:6px;box-shadow:0 1px 2px rgba(0,0,0,.03);animation:en-in .25s ease both;border-left:3px solid transparent}' +
    '.en-c.en-al{border-left-color:var(--red)}.en-c.en-av{border-left-color:var(--ora)}' +
    '@keyframes en-in{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}' +
    '.en-l1{display:flex;align-items:center;gap:6px;min-width:0;flex-wrap:wrap;row-gap:4px}.en-l1 .tg{flex:none}' +
    '.en-l1 strong{color:var(--tit);font-size:13.5px;white-space:nowrap}' +
    '.en-l1 .tg svg{width:11px;height:11px}' +
    '.en-tm{margin-left:auto;display:inline-flex;align-items:center;gap:4px;font-weight:800;font-size:12.5px;color:var(--sub);white-space:nowrap;font-variant-numeric:tabular-nums}' +
    '.en-tm svg{width:13px;height:13px}.en-tm.en-al{color:var(--red)}.en-tm.en-av{color:var(--ora)}.en-tm.ok{color:var(--pri-h)}' +
    '.en-ln{display:flex;align-items:flex-start;gap:6px;font-size:12.5px;color:var(--txt);min-width:0}' +
    '.en-ln svg{width:13px;height:13px;color:var(--mut);flex:none;margin-top:2px}' +
    '.en-ln span{min-width:0;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}' +
    '.en-ln .sub{color:var(--sub)}.en-ln .en-t1{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.en-ln .en-t1 i{font-style:normal;color:var(--sub)}' +
    '.en-ft{display:flex;gap:10px;flex-wrap:wrap;font-size:11.5px;color:var(--mut)}' +
    '.tg.en-wa{background:var(--pri-s);color:var(--pri-h)}.tg.en-tf{background:var(--blu-s);color:var(--blu)}' +
    '.en-vz{color:var(--mut);font-size:12.5px;text-align:center;padding:18px 8px;border:1px dashed var(--line);border-radius:var(--r)}' +
    '.en-erro{margin:12px;padding:14px;border-radius:var(--r);background:var(--red-s);color:var(--red);font-weight:700;display:flex;align-items:center;gap:10px;justify-content:space-between}' +
    '.en-mais{font-size:12px;font-weight:700;color:var(--pri-h);padding:4px 2px;text-align:left}' +
    '.en-sk{height:86px;border-radius:var(--r);background:linear-gradient(90deg,var(--soft),var(--soft3),var(--soft));background-size:200% 100%;animation:sk 1.2s infinite}' +
    '#abas .bdg.en-al{background:var(--red)}' +
    '@media (max-width:759px){.en-cols{grid-template-columns:1fr}.en-col+.en-col{margin-top:6px}.en-res{gap:6px;padding:8px 8px 0}.en-st b{font-size:17px}.en-top{padding:8px}.en-cols{padding:8px}}' +
    '@media (prefers-reduced-motion:reduce){.en-c,.en-sk,.en-at .ib.gira svg{animation:none}}';

  var S = {
    loja: lsGet('benfica-ent-loja', 'todas'), origem: lsGet('benfica-ent-origem', 'todas'), foco: '', q: '',
    dados: null, t: 0, carregando: false, erro: '', timer: null, mais: {}
  };

  function monta() {
    var abas = $('#abas'), corpo = $('#corpo');
    if (!abas || !corpo || $('#entregas')) return false;
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    var b = document.createElement('button'); b.dataset.aba = 'entregas'; b.innerHTML = 'Entregas <span class="bdg en-al" id="bdgEnt" hidden>0</span>';
    abas.appendChild(b);
    var sec = document.createElement('section'); sec.className = 'pn'; sec.id = 'entregas';
    sec.innerHTML = '<div class="en-top">' +
      '<div class="seg" id="enLoja"><button data-v="todas">Todas</button><button data-v="1">Matriz</button><button data-v="4">Barreira</button></div>' +
      '<div class="seg" id="enOrig"><button data-v="todas">Todas</button><button data-v="whatsapp">WhatsApp</button><button data-v="telefone">Telefone</button></div>' +
      '<label class="en-q">' + SVG.lupa + '<input id="enQ" placeholder="Venda, telefone, rua ou entregador" maxlength="40" autocomplete="off"></label>' +
      '<div class="en-at"><span id="enHora"></span><button class="ib" id="enAtu" title="Atualizar agora">' + SVG.atualiza + '</button></div>' +
      '</div><div class="en-res" id="enRes"></div><div class="en-cols" id="enCols"></div>';
    var ped = $('#pedido'); corpo.insertBefore(sec, ped || null);
    var l2 = $('.lnc2');
    if (l2) { var bl = document.createElement('button'); bl.type = 'button'; bl.dataset.vai = 'entregas'; bl.innerHTML = SVG.moto + 'Entregas'; l2.appendChild(bl); }
    liga(sec);
    return true;
  }

  function liga(sec) {
    $('#enLoja').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; S.loja = b.dataset.v; lsSet('benfica-ent-loja', S.loja); desenha(); });
    $('#enOrig').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; S.origem = b.dataset.v; lsSet('benfica-ent-origem', S.origem); desenha(); });
    var dq; $('#enQ').addEventListener('input', function () { var v = this.value; clearTimeout(dq); dq = setTimeout(function () { S.q = v.trim().toLowerCase(); desenha(); }, 200); });
    $('#enAtu').addEventListener('click', function () { carrega(true); });
    $('#enRes').addEventListener('click', function (e) { var b = e.target.closest('[data-foco]'); if (!b) return; S.foco = S.foco === b.dataset.foco ? '' : b.dataset.foco; desenha(); });
    $('#enCols').addEventListener('click', function (e) {
      var m = e.target.closest('[data-mais]'); if (m) { S.mais[m.dataset.mais] = true; desenha(); return; }
      if (e.target.closest('[data-tenta]')) carrega(true);
    });
    new MutationObserver(function () { visivel() ? inicia() : para(); }).observe(sec, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('visibilitychange', function () { if (document.hidden) para(); else if (visivel()) inicia(); });
    setTimeout(function () { carrega(false, true); }, 4000); /* contador da aba mesmo antes de abrir */
  }

  function visivel() { var s = $('#entregas'); return !!s && s.classList.contains('on') && !document.hidden; }
  function inicia() { if (S.timer) return; carrega(false); S.timer = setInterval(function () { carrega(false); }, ATUALIZA_MS); }
  function para() { if (S.timer) { clearInterval(S.timer); S.timer = null; } }

  function carrega(manual, silencioso) {
    if (S.carregando) return; S.carregando = true;
    var at = $('#enAtu'); if (at) at.classList.add('gira');
    if (!S.dados && !silencioso) esqueleto();
    var ctl = new AbortController(); var to = setTimeout(function () { ctl.abort(); }, 15000);
    fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ k: P.k || '', acao: 'entregas', ctx: { userId: P.user_LoggedIn || P.userId || '', ticketId: P.ticketId || '' } }), signal: ctl.signal })
      .then(function (r) { return r.json().catch(function () { return { ok: false, erro: 'resposta ' + r.status }; }); })
      .catch(function (e) { return { ok: false, erro: e.name === 'AbortError' ? 'tempo esgotado' : 'sem conexão' }; })
      .then(function (j) {
        clearTimeout(to); S.carregando = false; if (at) at.classList.remove('gira');
        if (!j || !j.ok) { S.erro = (j && j.erro) || 'erro'; if (!silencioso) desenha(); return; }
        S.erro = ''; S.dados = j; S.t = Date.now(); if (j.prazos) PRAZO = j.prazos;
        desenha();
      });
  }

  function esqueleto() { var c = $('#enCols'); if (!c) return; var col = '<div class="en-col"><div class="en-sk"></div><div class="en-sk"></div></div>'; c.innerHTML = col + col + col; $('#enRes').innerHTML = ''; }

  /* minutos atualizados entre uma leitura e outra */
  function passou() { return S.t ? Math.floor((Date.now() - S.t) / 60000) : 0; }
  function minEspera(x) { return x.min_lanc == null ? null : x.min_lanc + passou(); }
  function minRua(x) { return x.min_saiu == null ? null : x.min_saiu + passou(); }
  function nivel(x) {
    if (x.etapa === 'espera') { var m = minEspera(x); return m >= PRAZO.espera ? 'en-al' : (m >= PRAZO.espera * 0.66 ? 'en-av' : ''); }
    if (x.etapa === 'rua') { var r = minRua(x); return r >= PRAZO.rua ? 'en-al' : (r >= PRAZO.rua * 0.66 ? 'en-av' : ''); }
    return '';
  }

  function filtra(lista) {
    return lista.filter(function (x) {
      if (S.loja !== 'todas' && String(x.loja) !== String(S.loja)) return false;
      if (S.origem !== 'todas' && x.origem !== S.origem) return false;
      if (S.q) {
        var q = S.q, qd = q.replace(/\D/g, '');
        var alvo = [x.venda, x.pedido, x.endereco, x.entregador, x.cliente].join(' ').toLowerCase();
        if (alvo.indexOf(q) < 0 && !(qd.length >= 4 && String(x.telefone || '').indexOf(qd) >= 0)) return false;
      }
      return true;
    });
  }

  function desenha() {
    var cols = $('#enCols'), res = $('#enRes'); if (!cols) return;
    marcaSeg('#enLoja', S.loja); marcaSeg('#enOrig', S.origem);
    if (S.erro && !S.dados) {
      var msg = S.erro === 'chave' ? 'Painel sem a chave de acesso na URL do iFrame' : (S.erro === 'banco' ? 'O banco do ERP não respondeu' : 'Não consegui ler as entregas (' + S.erro + ')');
      res.innerHTML = ''; cols.innerHTML = '<div class="en-erro" style="grid-column:1/-1">' + esc(msg) + '<button class="bt sec" data-tenta>Tentar de novo</button></div>'; return;
    }
    if (!S.dados) return;
    var todas = S.dados.itens || [];
    var lista = filtra(todas);
    var esp = lista.filter(function (x) { return x.etapa === 'espera'; }).sort(function (a, b) { return (minEspera(b) || 0) - (minEspera(a) || 0); });
    var rua = lista.filter(function (x) { return x.etapa === 'rua'; }).sort(function (a, b) { return (minRua(b) || 0) - (minRua(a) || 0); });
    var hoje = String(S.dados.agora || '').slice(0, 10);
    var ent = lista.filter(function (x) { return x.etapa === 'entregue' && String(x.finalizado || x.lancado || '').slice(0, 10) === hoje; }).sort(function (a, b) { return String(b.finalizado || '').localeCompare(String(a.finalizado || '')); });
    var canc = lista.filter(function (x) { return x.etapa === 'cancelado'; }).length;
    var alE = esp.filter(function (x) { return nivel(x) === 'en-al'; }).length, alR = rua.filter(function (x) { return nivel(x) === 'en-al'; }).length;
    var rotas = ent.map(function (x) { return x.min_rota; }).filter(function (m) { return m != null && m >= 0 && m < 600; });
    var media = rotas.length ? Math.round(rotas.reduce(function (s, m) { return s + m; }, 0) / rotas.length) : null;

    res.innerHTML =
      stat('espera', esp.length, 'Esperando entregador', alE ? alE + ' acima de ' + PRAZO.espera + ' min' : 'no prazo', alE) +
      stat('rua', rua.length, 'Na rua', alR ? alR + ' acima de ' + dur(PRAZO.rua) : 'no prazo', alR) +
      stat('entregue', ent.length, 'Entregues hoje', media != null ? 'rota média ' + dur(media) : (canc ? canc + ' cancelada' + (canc > 1 ? 's' : '') : ''), 0);

    var mostra = function (k) { return !S.foco || S.foco === k; };
    cols.style.gridTemplateColumns = S.foco ? '1fr' : '';
    cols.innerHTML =
      (mostra('espera') ? coluna('espera', 'Esperando entregador', 'var(--ora)', esp, 'Nenhuma entrega esperando entregador.') : '') +
      (mostra('rua') ? coluna('rua', 'Na rua', 'var(--blu)', rua, 'Nenhuma entrega na rua agora.') : '') +
      (mostra('entregue') ? coluna('entregue', 'Entregues hoje', 'var(--pri)', ent, 'Nenhuma entrega concluída hoje ainda.') : '');

    $('#enHora').textContent = S.erro ? 'sem atualizar (' + S.erro + ')' : 'atualizado às ' + hora(S.dados.agora);
    var bdg = $('#bdgEnt'); var nal = (filtraBadge(todas)); if (bdg) { bdg.hidden = !nal; bdg.textContent = nal; bdg.title = nal + ' entrega' + (nal > 1 ? 's' : '') + ' fora do prazo'; }
  }

  function filtraBadge(todas) { return todas.filter(function (x) { return (x.etapa === 'espera' || x.etapa === 'rua') && nivel(x) === 'en-al' && (S.loja === 'todas' || String(x.loja) === String(S.loja)); }).length; }
  function marcaSeg(sel, v) { var el = $(sel); if (!el) return; Array.prototype.forEach.call(el.querySelectorAll('button'), function (b) { b.classList.toggle('on', String(b.dataset.v) === String(v)); }); }
  function stat(k, n, rot, sub, al) { return '<button class="en-st' + (S.foco === k ? ' on' : '') + '" data-foco="' + k + '" title="' + (S.foco === k ? 'Ver as três colunas' : 'Ver só esta coluna') + '"><span>' + esc(rot) + '</span><b>' + n + '</b><i' + (al ? ' class="al"' : '') + '>' + esc(sub) + '</i></button>'; }

  function coluna(k, tit, cor, itens, vazio) {
    var lim = S.mais[k] ? itens.length : 30;
    var h = '<div class="en-col"><div class="en-ch"><span class="dot" style="background:' + cor + '"></span>' + esc(tit) + ' <em>' + itens.length + '</em></div>';
    if (!itens.length) h += '<div class="en-vz">' + esc(vazio) + '</div>';
    itens.slice(0, lim).forEach(function (x) { h += cartao(x); });
    if (itens.length > lim) h += '<button class="en-mais" data-mais="' + k + '">Mostrar mais ' + (itens.length - lim) + '</button>';
    return h + '</div>';
  }

  function cartao(x) {
    var nv = nivel(x), tm = '';
    if (x.etapa === 'espera') tm = '<span class="en-tm ' + nv + '" title="Lançada às ' + hora(x.lancado) + '">' + SVG.relogio + dur(minEspera(x)) + '</span>';
    else if (x.etapa === 'rua') tm = '<span class="en-tm ' + nv + '" title="Saiu às ' + hora(x.saiu) + '">' + SVG.relogio + dur(minRua(x)) + '</span>';
    else if (x.etapa === 'entregue') tm = '<span class="en-tm ok" title="Baixa às ' + hora(x.finalizado) + '">' + SVG.ok + hora(x.finalizado) + '</span>';
    var org = x.origem === 'whatsapp' ? '<span class="tg en-wa">' + SVG.zap + 'WhatsApp</span>' : '<span class="tg en-tf">' + SVG.tel + 'Telefone</span>';
    var loja = S.loja === 'todas' ? '<span class="tg">' + esc(LOJAS[x.loja] || ('Loja ' + x.loja)) + '</span>' : '';
    var h = '<div class="en-c ' + nv + '"><div class="en-l1"><strong>Venda ' + esc(x.venda) + '</strong>' + org + loja + tm + '</div>';
    if (x.cliente) h += '<div class="en-ln">' + SVG.caixa + '<span>' + esc(cap(x.cliente)) + '</span></div>';
    if (x.endereco) h += '<div class="en-ln">' + SVG.pin + '<span>' + esc(x.endereco) + '</span></div>';
    var comEnt = !!(x.entregador && x.etapa !== 'espera');
    var t1 = comEnt ? esc(cap(x.entregador)) + (x.telefone ? ' <i>· ' + esc(fone(x.telefone)) + '</i>' : '') : (x.telefone ? esc(fone(x.telefone)) : '');
    if (t1) h += '<div class="en-ln">' + (comEnt ? SVG.moto : SVG.tel) + '<span class="en-t1">' + t1 + '</span></div>';
    var ft = ['lançada ' + hora(x.lancado)];
    if (x.saiu) ft.push('saiu ' + hora(x.saiu));
    if (x.etapa === 'entregue' && x.min_rota != null) ft.push('rota ' + dur(x.min_rota));
    if (x.pedido) ft.push('pedido ' + esc(x.pedido));
    h += '<div class="en-ft">' + ft.map(function (s) { return '<span>' + s + '</span>'; }).join('') + '</div></div>';
    return h;
  }

  if (!monta()) document.addEventListener('DOMContentLoaded', monta);
  setInterval(function () { if (visivel() && S.dados) desenha(); }, 30000); /* relógio dos cartões entre leituras */
})();
