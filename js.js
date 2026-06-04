    const IMG    = 'https://image.tmdb.org/t/p/w300';
    const IMG_BG = 'https://image.tmdb.org/t/p/w1280';
    const BASE   = 'https://api.themoviedb.org/3';
    let CHAVE = '';

    const PAGINAS = {
        home:   { endpoint: '/trending/all/week',   label: 'Em Alta Esta Semana', badge: 'Trending' },
        series: { endpoint: '/tv/popular',           label: 'Séries Populares',    badge: 'Séries'   },
        filmes: { endpoint: '/movie/popular',        label: 'Filmes Populares',    badge: 'Filmes'   }
    };

    /* ── SETUP SCREEN ── */
    function mostrarSetup(erro) {
        document.getElementById('tela').innerHTML = `
            <div class="setup">
                <div class="setup-logo"><span>Drama</span>Mix</div>
                <p>Para começar, insira sua chave gratuita da API do TMDB.<br>Leva menos de 2 minutos para criar.</p>
                <div class="setup-box">
                    <h3>CHAVE DA API TMDB</h3>
                    <div class="setup-row">
                        <input id="inp-chave" type="text" placeholder="Ex: a1b2c3d4e5f6..." autocomplete="off" />
                        <button onclick="tentarChave()">Entrar</button>
                    </div>
                    <div class="setup-err" id="setup-err">${erro || ''}</div>
                </div>
                <a class="setup-link" href="https://www.themoviedb.org/settings/api" target="_blank">→ Criar conta gratuita e pegar minha chave</a>
                <p class="setup-tip">Cadastro gratuito · A chave é gerada instantaneamente<br>Guarde a "API Key (v3 auth)"</p>
            </div>`;
        const inp = document.getElementById('inp-chave');
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') tentarChave(); });
        if (CHAVE) inp.value = CHAVE;
    }

    async function tentarChave() {
        const inp = document.getElementById('inp-chave');
        const btn = inp.nextElementSibling;
        const err = document.getElementById('setup-err');
        const chave = inp.value.trim();

        if (!chave) { err.textContent = 'Cole a chave antes de continuar.'; return; }

        btn.textContent = 'Verificando…';
        btn.disabled = true;
        inp.disabled = true;
        err.textContent = '';

        try {
            const res = await fetch(`${BASE}/trending/all/week?api_key=${chave}&language=pt-BR`);
            const json = await res.json();
            if (json.success === false || !json.results) throw new Error(json.status_message || 'Chave inválida');
            CHAVE = chave;
            localStorage.setItem('dramamix_chave', chave);
            renderizarConteudo(json.results, 'home');
        } catch(e) {
            err.textContent = '❌ Chave inválida ou sem conexão. Tente novamente.';
            btn.textContent = 'Entrar';
            btn.disabled = false;
            inp.disabled = false;
        }
    }

    /* ── NAVEGAÇÃO ── */
    document.getElementById('catalogo').addEventListener('click', e => {
        const link = e.target.closest('a[data-page]');
        if (!link) return;
        e.preventDefault();
        document.querySelectorAll('.catalogo a').forEach(a => a.classList.remove('active'));
        link.classList.add('active');
        carregarPagina(link.dataset.page);
    });

    /* ── CARREGAR PÁGINA ── */
    async function carregarPagina(page) {
        const tela = document.getElementById('tela');
        tela.innerHTML = '<div id="loader"><div class="spinner"></div>Buscando conteúdo…</div>';
        try {
            const ep = PAGINAS[page];
            const res = await fetch(`${BASE}${ep.endpoint}?api_key=${CHAVE}&language=pt-BR`);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            if (json.success === false) throw new Error(json.status_message || 'Erro na API');
            renderizarConteudo(json.results || [], page);
        } catch(err) {
            document.getElementById('tela').innerHTML = `
                <div id="error-msg">
                    ⚠️ Não foi possível carregar o conteúdo.<br>
                    Verifique sua conexão e tente novamente.<br>
                    <small style="color:#333;display:block;margin-top:6px">${err.message}</small>
                    <button onclick="carregarPagina('${page}')">Tentar novamente</button>
                </div>`;
        }
    }

    /* ── RENDERIZAR ── */
    function renderizarConteudo(items, page) {
        const tela = document.getElementById('tela');
        const ep   = PAGINAS[page];
        const hero = items[0] || {};

        const heroBg    = hero.backdrop_path ? `${IMG_BG}${hero.backdrop_path}` : '';
        const heroTitle = (hero.title || hero.name || '').toUpperCase();
        const heroSub   = (hero.overview || '').substring(0, 120) + ((hero.overview || '').length > 120 ? '…' : '');
        const heroStar  = hero.vote_average ? '★ ' + Number(hero.vote_average).toFixed(1) + ' / 10' : '';

        const cards = items.slice(0, 20).map((item, i) => {
            const title  = item.title || item.name || 'Sem título';
            const poster = item.poster_path ? `${IMG}${item.poster_path}` : null;
            const rating = item.vote_average ? Number(item.vote_average).toFixed(1) : '—';
            const year   = (item.release_date || item.first_air_date || '').substring(0, 4) || '—';
            const tipo   = item.media_type === 'tv' ? 'Série' : item.media_type === 'movie' ? 'Filme' : (page === 'series' ? 'Série' : 'Filme');
            return `
                <div class="card" style="animation-delay:${i * .04}s">
                    ${poster
                        ? `<img src="${poster}" alt="${title}" loading="lazy">`
                        : `<div class="card-ph">SEM IMAGEM</div>`}
                    <div class="card-body">
                        <div class="card-title" title="${title}">${title}</div>
                        <div class="card-meta">
                            <span>${year} · ${tipo}</span>
                            <span class="card-star">★ ${rating}</span>
                        </div>
                    </div>
                </div>`;
        }).join('');

        tela.innerHTML = `
            <div id="hero">
                <div id="hero-bg" style="background-image:url('${heroBg}')"></div>
                <div id="hero-content">
                    <div id="hero-badge">${ep.badge}</div>
                    <div id="hero-title">${heroTitle}</div>
                    <div id="hero-sub">${heroSub}</div>
                    <div id="hero-rating">${heroStar}</div>
                </div>
            </div>
            <div class="section-title"><em>${ep.badge}</em> — ${ep.label}</div>
            <div id="grid">${cards}</div>`;
    }

    /* ── INIT ── */
    function init() {
        const salva = localStorage.getItem('dramamix_chave');
        if (salva) {
            CHAVE = salva;
            carregarPagina('home');
        } else {
            mostrarSetup();
        }
    }

    init();