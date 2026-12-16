/* Painel de pedidos da Drogaria Benfica: deixa o iframe do painel sair da coluna do ticket
   (janela solta que se arrasta, ou tela cheia). Só age no iframe cujo endereço tem
   "benfica-vitrine/painel"; qualquer outro iframe ou empresa do bot fica igual. */
(function () {
  if (window.__benficaPainel) return;
  window.__benficaPainel = 2;
  var ALVO = /benfica-vitrine\/painel/;
  var CHAVE = 'benficaPainelGeo';
  var G = (function () { try { return JSON.parse(localStorage.getItem(CHAVE) || '{}') || {}; } catch (e) { return {}; } })();
  var modo = 'lateral', atual = null;
  var tGrava;
  function adia() { clearTimeout(tGrava); tGrava = setTimeout(grava, 400); }
  function grava() { try { localStorage.setItem(CHAVE, JSON.stringify({ x: G.x, y: G.y, w: G.w, h: G.h })); } catch (e) {} }
  function frameDe(src) {
    var fs = document.getElementsByTagName('iframe');
    for (var i = 0; i < fs.length; i++) if (fs[i].contentWindow === src) return fs[i];
    return null;
  }
  function limita() {
    var W = window.innerWidth, H = window.innerHeight;
    G.w = Math.max(560, Math.min(G.w || Math.min(1200, W - 48), W - 16));
    G.h = Math.max(420, Math.min(G.h || Math.min(800, H - 48), H - 16));
    if (G.x == null) G.x = Math.round((W - G.w) / 2);
    if (G.y == null) G.y = Math.round((H - G.h) / 2);
    G.x = Math.round(Math.max(80 - G.w, Math.min(G.x, W - 80)));
    G.y = Math.round(Math.max(0, Math.min(G.y, H - 48)));
  }
  /* O drawer do contato cria o próprio empilhamento (z-index 1200): enquanto o painel está
     solto ou em tela cheia, os ancestrais sobem para 1302 (acima do menu 1301 e dos modais 1300). */
  function sobe(f, on) {
    if (!on) {
      var es = document.querySelectorAll('[data-z-painel]');
      for (var i = 0; i < es.length; i++) { es[i].style.zIndex = es[i].getAttribute('data-z-painel'); es[i].removeAttribute('data-z-painel'); }
      return;
    }
    for (var el = f.parentElement; el && el !== document.body; el = el.parentElement) {
      var cs = getComputedStyle(el);
      if (cs.position !== 'static' && cs.zIndex !== 'auto') {
        if (!el.hasAttribute('data-z-painel')) el.setAttribute('data-z-painel', el.style.zIndex || '');
        el.style.zIndex = '1302';
      }
    }
  }
  var SOMBRA = ';z-index:1302;border:0;border-radius:16px;box-shadow:0 24px 64px rgba(15,23,42,.28);background:#fafafa';
  function aplica(f) {
    if (!f.hasAttribute('data-css-orig')) f.setAttribute('data-css-orig', f.style.cssText || '');
    var base = f.getAttribute('data-css-orig');
    sobe(f, modo !== 'lateral');
    if (modo === 'janela') {
      limita();
      f.style.cssText = base + ';position:fixed;left:' + G.x + 'px;top:' + G.y + 'px;width:' + G.w + 'px;height:' + G.h + 'px' + SOMBRA;
    } else if (modo === 'cheia') {
      f.style.cssText = base + ';position:fixed;left:8px;top:8px;width:calc(100vw - 16px);height:calc(100vh - 16px)' + SOMBRA;
    } else {
      f.style.cssText = base;
    }
  }
  function estado(src) { try { src.postMessage({ prismePainel: 1, tipo: 'estado', modo: modo }, '*'); } catch (e) {} }
  window.addEventListener('message', function (e) {
    var d = e.data;
    if (!d || d.prismePainel !== 1) return;
    var f = frameDe(e.source);
    if (!f || !ALVO.test(f.src || '')) return;
    if (f !== atual) { atual = f; modo = 'lateral'; }
    if (d.tipo === 'ola') { aplica(f); estado(e.source); }
    else if (d.tipo === 'modo' && /^(lateral|janela|cheia)$/.test(d.modo)) { modo = d.modo; aplica(f); estado(e.source); }
    else if (d.tipo === 'mover' && modo === 'janela') { G.x += Number(d.dx) || 0; G.y += Number(d.dy) || 0; aplica(f); adia(); }
    else if (d.tipo === 'redimensionar' && modo === 'janela') { G.w += Number(d.dx) || 0; G.h += Number(d.dy) || 0; aplica(f); adia(); }
    else if (d.tipo === 'solta') grava();
  });
  window.addEventListener('resize', function () {
    if (atual && atual.isConnected && modo === 'janela') aplica(atual);
  });
})();
