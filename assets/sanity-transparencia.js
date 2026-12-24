/* =====================================================================
   Portal da Transparência + Sanity (somente leitura).

   Mostra no site os itens "Prestação de Contas / Transparência" publicados
   no painel. Os cartões escritos direto no HTML continuam na página; os do
   Sanity entram antes deles. Se o Sanity falhar, a página fica como estava.

   Depende de sanity-config.js e sanity-news.js (carregar antes deste).
   ===================================================================== */
(function () {
  'use strict';

  var S = window.AME_SANITY;
  if (!S) { return; }
  var esc = S.escapaHTML;

  var SECOES = {
    'prestacao-de-contas': { icone: '💰', nome: 'Prestação de Contas' },
    'relatorios':          { icone: '📄', nome: 'Relatórios e documentos' },
    'dados-e-impactos':    { icone: '📊', nome: 'Dados e Impactos' }
  };
  var ORDEM = ['prestacao-de-contas', 'relatorios', 'dados-e-impactos'];
  var ANOS_COM_PAGINA = [2022, 2023, 2024, 2025, 2026];

  var CAMPOS = '{_id,title,ano,secao,resumo,linkExterno,"temTexto":count(texto)>0,' +
    '"docs":documentos[defined(asset)]{nome,"url":asset->url,"arquivo":asset->originalFilename,"ext":asset->extension}}';

  function parametro(nome) {
    return new URLSearchParams(window.location.search).get(nome);
  }
  function linkSeguro(u) { return /^https?:\/\//i.test(u || '') ? u : ''; }
  function docsValidos(item) {
    return (item.docs || []).filter(function (d) { return d && linkSeguro(d.url); });
  }
  function paginaDoAno(ano) {
    return ANOS_COM_PAGINA.indexOf(ano) >= 0 ?
      'transparencia-' + ano + '.html' : 'transparencia-ano.html?ano=' + ano;
  }
  function rotuloSecao(secao, ano) {
    return secao === 'prestacao-de-contas' ? SECOES[secao].nome + ' ' + ano :
      SECOES[secao].nome + ' de ' + ano;
  }

  // ---- cartões --------------------------------------------------------
  function cartao(item) {
    var docs = docsValidos(item);
    var externo = linkSeguro(item.linkExterno);
    var href, rotulo, novaAba = true;
    if (item.temTexto || docs.length + (externo ? 1 : 0) > 1) {
      href = 'transparencia-documento.html?id=' + encodeURIComponent(item._id);
      rotulo = item.temTexto ? 'Ver detalhes' : 'Ver documentos';
      novaAba = false;
    } else if (docs.length) {
      href = docs[0].url;
      rotulo = 'Acessar ' + (docs[0].ext || 'arquivo').toUpperCase();
    } else {
      href = externo;
      rotulo = 'Acessar';
    }
    return '<div class="card"><div class="icon">' + SECOES[item.secao].icone + '</div>' +
      '<h3>' + esc(item.title) + '</h3>' +
      (item.resumo ? '<p>' + esc(item.resumo) + '</p>' : '') +
      (href ? '<a class="card-link" href="' + esc(href) + '"' +
        (novaAba ? ' target="_blank" rel="noopener"' : '') + '>' + rotulo + ' →</a>' : '') +
      '</div>';
  }

  // ---- página de um ano ----------------------------------------------
  function preencheAno() {
    var raiz = document.querySelector('[data-transparencia-ano]');
    if (!raiz) { return; }
    var fixo = raiz.getAttribute('data-transparencia-ano');
    var ano = Number(fixo || parametro('ano'));
    var aviso = document.querySelector('[data-transparencia-aviso]');
    function avisa(t) { if (aviso) { aviso.textContent = t; aviso.hidden = false; } }

    if (!fixo) {
      if (!(ano >= 2000 && ano <= 2100 && ano % 1 === 0)) {
        avisa('Escolha um ano no Portal da Transparência.');
        return;
      }
      document.title = 'Transparência ' + ano + ' — Instituto de Direitos Humanos AME';
      Array.prototype.forEach.call(document.querySelectorAll('[data-ano-texto]'), function (el) {
        el.textContent = ano;
      });
    }

    S.consulta('*[_type=="prestacaoContas" && ano==$ano]' +
      '|order(coalesce(publishedAt,_createdAt) desc)' + CAMPOS, { ano: ano })
      .then(function (lista) {
        lista = (lista || []).filter(function (i) { return SECOES[i.secao]; });
        if (!lista.length) { avisa('Ainda não há documentos publicados para este ano.'); return; }
        if (aviso) { aviso.hidden = true; }
        ORDEM.forEach(function (secao) {
          var alvo = raiz.querySelector('[data-transparencia-secao="' + secao + '"]');
          var itens = lista.filter(function (i) { return i.secao === secao; });
          if (!alvo || !itens.length) { return; }
          alvo.insertAdjacentHTML('afterbegin', itens.map(cartao).join(''));
          var bloco = alvo.closest('.section');
          if (bloco) { bloco.hidden = false; }
        });
        // O navegador procurou a âncora antes de os cartões chegarem.
        var id = window.location.hash.slice(1);
        var destino = SECOES[id] && document.getElementById(id);
        if (destino && !destino.hidden) { destino.scrollIntoView(); }
      })
      .catch(function () { avisa('Não foi possível carregar os documentos agora. Tente de novo em instantes.'); });
  }

  // ---- índice dos anos (transparencia.html) ---------------------------
  function preencheIndice() {
    var grade = document.querySelector('[data-transparencia-indice]');
    if (!grade) { return; }
    S.consulta('*[_type=="prestacaoContas" && defined(ano)]{ano,secao}').then(function (lista) {
      var anos = {};
      (lista || []).forEach(function (i) {
        if (!SECOES[i.secao]) { return; }
        (anos[i.ano] = anos[i.ano] || {})[i.secao] = true;
      });
      function link(ano, secao) {
        return '<a href="' + paginaDoAno(ano) + '#' + secao + '">' + rotuloSecao(secao, ano) + '</a>';
      }
      Object.keys(anos).map(Number).sort().forEach(function (ano) {
        var card = grade.querySelector('[data-ano="' + ano + '"]');
        if (card) {
          ORDEM.forEach(function (secao) {
            var breve = card.querySelector('[data-em-breve="' + secao + '"]');
            if (breve && anos[ano][secao]) { breve.outerHTML = link(ano, secao); }
          });
          return;
        }
        grade.insertAdjacentHTML('beforeend',
          '<div class="card di-ano-card" data-ano="' + ano + '"><span class="di-ano">' + ano +
          '</span><ul class="di-ano-lista">' + ORDEM.map(function (secao) {
            return '<li>' + (anos[ano][secao] ? link(ano, secao) :
              '<span class="di-em-breve">' + rotuloSecao(secao, ano) + '<em>Em breve</em></span>') + '</li>';
          }).join('') + '</ul></div>');
      });
    }).catch(function () { /* mantém o índice estático */ });
  }

  // ---- página de um item (transparencia-documento.html?id=...) --------
  function preencheDocumento() {
    var alvo = document.querySelector('[data-transparencia-documento]');
    if (!alvo) { return; }
    function mensagem(titulo, texto) {
      alvo.innerHTML = '<div class="container noticia-artigo"><h1>' + titulo + '</h1><p>' + texto +
        '</p><p class="noticia-voltar"><a class="card-link" href="transparencia.html">' +
        '← Voltar para o Portal da Transparência</a></p></div>';
    }
    var id = parametro('id');
    if (!id) { mensagem('Documento não encontrado', 'O endereço está incompleto.'); return; }

    S.consulta('*[_type=="prestacaoContas" && _id==$id][0]' +
      CAMPOS.replace('{_id,', '{_id,texto,'), { id: id }).then(function (item) {
      if (!item || !SECOES[item.secao]) {
        mensagem('Documento não encontrado', 'Este documento não está mais disponível.');
        return;
      }
      document.title = item.title + ' — Transparência — Instituto de Direitos Humanos AME';
      var pagina = paginaDoAno(item.ano) + '#' + item.secao;
      var arquivos = docsValidos(item).map(function (d) {
        return { url: d.url, nome: d.nome || d.arquivo || 'Documento', ext: (d.ext || '').toUpperCase() };
      });
      if (linkSeguro(item.linkExterno)) {
        arquivos.push({ url: item.linkExterno, nome: 'Acessar documento externo', ext: 'LINK' });
      }
      alvo.innerHTML = '<div class="container noticia-artigo">' +
        '<div class="breadcrumb"><a href="index.html">Início</a> › ' +
          '<a href="transparencia.html">Portal da Transparência</a> › ' +
          '<a href="' + pagina + '">' + item.ano + '</a></div>' +
        '<div class="meta"><span>' + rotuloSecao(item.secao, item.ano) + '</span></div>' +
        '<h1>' + esc(item.title) + '</h1>' +
        (item.resumo ? '<p class="noticia-resumo">' + esc(item.resumo) + '</p>' : '') +
        '<div class="noticia-corpo">' + S.portableTextHTML(item.texto) +
        (arquivos.length ? '<h2>Documentos</h2><ul class="transp-docs">' + arquivos.map(function (a) {
          return '<li><a href="' + esc(a.url) + '" target="_blank" rel="noopener"><span>' + esc(a.nome) +
            '</span><em>' + esc(a.ext) + '</em></a></li>';
        }).join('') + '</ul>' : '') + '</div>' +
        '<p class="noticia-voltar"><a class="card-link" href="' + pagina + '">← Voltar para ' +
          item.ano + '</a></p></div>';
    }).catch(function () {
      mensagem('Não foi possível carregar', 'Tente de novo em instantes.');
    });
  }

  preencheAno();
  preencheIndice();
  preencheDocumento();
})();
