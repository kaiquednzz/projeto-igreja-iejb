// Decisão do dono do site: as animações rodam para todos, mesmo com "reduzir movimento"
// ligado no sistema (muita gente tem sem saber, ex.: "Efeitos de animação" desligado no
// Windows, e o site ficava parado). A constante continua para os pontos que a consultam.
const reduzirMovimento = false;

// Navegador sem IntersectionObserver (muito antigo): marca html.sem-observer, então nada
// fica invisível esperando o reveal, e os efeitos que dependem de rolagem são pulados.
// O html.js continua: ele significa "o script.js carregou" (sem ele, o CSS esconde os
// botões que só funcionam com JS, como o menu do celular)
const temObserver = 'IntersectionObserver' in window;
if (!temObserver) document.documentElement.classList.add('sem-observer');

// Reveal: os elementos que entram na tela na mesma "leva" aparecem em cascata,
// um 70ms depois do outro (--atraso no CSS). Quem entra sozinho aparece na hora.
// Também revela o que já ficou acima da tela (ex.: recarregar a página no meio dela).

// Títulos cinéticos: cada palavra dos títulos de seção (h2/h3 .reveal) fica dentro de
// uma "máscara" (.palavra) e sobe de trás dela, uma depois da outra, quando o título
// ganha .visible. Os espaços continuam como texto entre os spans, então o textContent,
// o leitor de tela e quem lê o título pelo DOM veem a mesma frase de antes.
function dividirEmPalavras(titulo) {
    let i = 0;
    const andar = no => [...no.childNodes].forEach(filho => {
        if (filho.nodeType === Node.ELEMENT_NODE) return andar(filho);
        if (filho.nodeType !== Node.TEXT_NODE || !filho.textContent.trim()) return;
        const frag = document.createDocumentFragment();
        filho.textContent.split(/(\s+)/).forEach(pedaco => {
            if (!pedaco) return;
            if (!pedaco.trim()) return frag.append(pedaco);
            const mascara = document.createElement('span');
            mascara.className = 'palavra';
            const interna = document.createElement('span');
            interna.textContent = pedaco;
            interna.style.setProperty('--i', i++);
            mascara.append(interna);
            frag.append(mascara);
        });
        filho.replaceWith(frag);
    });
    andar(titulo);
    titulo.classList.add('titulo-cinetico');
}

if (temObserver) {
    document.querySelectorAll('h2.reveal, h3.reveal').forEach(dividirEmPalavras);

    const observadorReveal = new IntersectionObserver((entries) => {
        let ordem = 0;
        entries.forEach(entry => {
            const jaPassou = entry.boundingClientRect.bottom < 0;
            if (!entry.isIntersecting && !jaPassou) return;
            entry.target.style.setProperty('--atraso', `${Math.min(ordem++, 6) * 0.07}s`);
            entry.target.classList.add('visible');
            observadorReveal.unobserve(entry.target);
        });
    }, { rootMargin: '0px 0px -8% 0px' });

    document.querySelectorAll('.reveal').forEach(el => observadorReveal.observe(el));
}

// Aviso rápido (toast)

// A região viva (role=status) é criada vazia logo no início: um leitor de tela só anuncia
// mudanças em regiões que já existiam antes do texto aparecer
const toast = document.createElement('div');
toast.className = 'toast';
toast.setAttribute('role', 'status');
toast.setAttribute('aria-live', 'polite');
document.body.appendChild(toast);

let toastTimer;
function mostrarToast(mensagem) {
    clearTimeout(toastTimer);
    toast.textContent = '';
    // Esvazia e repõe num instante, para a mesma mensagem ser anunciada de novo se repetir
    toastTimer = setTimeout(() => {
        toast.textContent = mensagem;
        toast.classList.add('visivel');
        toastTimer = setTimeout(() => {
            toast.classList.remove('visivel');
            toastTimer = setTimeout(() => { toast.textContent = ''; }, 400);
        }, 2200);
    }, 50);
}

async function copiarTexto(texto, mensagemOk) {
    try {
        await navigator.clipboard.writeText(texto);
        mostrarToast(mensagemOk);
    } catch {
        mostrarToast('Não foi possível copiar. Copie manualmente.');
    }
}

// Menu Hamburguer

const header = document.querySelector('header');
const mobileMenu = document.querySelector('.mobile-menu');
const nav = document.querySelector('header nav');

if (mobileMenu && nav) {
    const alternarMenu = (aberto) => {
        const ativo = aberto ?? !nav.classList.contains('ativo');
        nav.classList.toggle('ativo', ativo);
        mobileMenu.setAttribute('aria-expanded', String(ativo));
        mobileMenu.setAttribute('aria-label', ativo ? 'Fechar menu' : 'Abrir menu');
    };

    mobileMenu.addEventListener('click', () => {
        alternarMenu();
        // No HTML o painel vem antes do botão: sem isso, o Tab de quem usa teclado pularia os links
        if (nav.classList.contains('ativo')) nav.querySelector('a').focus({ preventScroll: true });
    });
    header.querySelectorAll('nav a, p a').forEach(a => a.addEventListener('click', () => alternarMenu(false)));
    header.addEventListener('focusout', (e) => {
        if (nav.classList.contains('ativo') && !header.contains(e.relatedTarget)) alternarMenu(false);
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && nav.classList.contains('ativo')) {
            alternarMenu(false);
            mobileMenu.focus();
        }
    });
    // Tocar fora do header fecha o menu
    document.addEventListener('click', (e) => {
        if (nav.classList.contains('ativo') && !header.contains(e.target)) alternarMenu(false);
    });
}

// Link ativo no menu: a pílula de vidro desliza até o link da seção que está sendo lida

const linksMenu = [...document.querySelectorAll('header nav a[href*="#"]')];
// Só na home os links apontam para seções da própria página (nas outras, getElementById não acha nada)
const paresMenu = linksMenu
    .map(link => ({ link, secao: document.getElementById(link.hash.slice(1)) }))
    .filter(par => par.secao);

const indicador = document.createElement('span');
indicador.className = 'nav-indicador';
indicador.setAttribute('aria-hidden', 'true');
if (nav) nav.prepend(indicador);

let linkAtivo = null;

function moverIndicador() {
    const alvo = linkAtivo || (nav && nav.querySelector('a[aria-current="page"]'));
    if (!alvo || getComputedStyle(indicador).display === 'none') {
        indicador.classList.remove('visivel');
        return;
    }
    const jaVisivel = indicador.classList.contains('visivel');
    // Quando aparece pela primeira vez, surge já no lugar em vez de deslizar do canto
    if (!jaVisivel) indicador.style.transition = 'none';
    indicador.style.setProperty('--x', `${alvo.offsetLeft}px`);
    indicador.style.setProperty('--y', `${alvo.offsetTop}px`);
    indicador.style.setProperty('--w', `${alvo.offsetWidth}px`);
    indicador.style.setProperty('--h', `${alvo.offsetHeight}px`);
    if (!jaVisivel) {
        indicador.getBoundingClientRect(); // aplica a posição antes de religar a transição
        indicador.style.transition = '';
    }
    indicador.classList.add('visivel');
}

// Ativo = a última seção do menu cujo topo já passou de 40% da tela. Assim o link
// continua aceso enquanto você lê as seções que vêm depois dela.
function atualizarLinkAtivo() {
    const linha = window.innerHeight * 0.4;
    let novo = null;
    paresMenu.forEach(({ link, secao }) => {
        if (!secao.hidden && secao.getBoundingClientRect().top <= linha) novo = link;
    });
    if (novo === linkAtivo) return;
    linkAtivo = novo;
    linksMenu.forEach(a => a.classList.toggle('link-ativo', a === novo));
    moverIndicador();
}

// Header que se adapta ao fundo: quando uma seção escura passa por trás, o vidro
// escurece e o texto fica branco (como as barras do iOS)

const SECOES_ESCURAS = '.hero, .brand, .galeria, .depoimentos, .domingo, footer, .pag-galeria-hero, .album-fundacao';

// Fallback (navegador sem IntersectionObserver): olha o que está atrás do centro do header.
// É um hit-test com layout forçado, caro demais para rodar a cada quadro da rolagem
function atualizarTemaHeader() {
    const caixa = header.getBoundingClientRect();
    const atras = document.elementsFromPoint(caixa.left + caixa.width / 2, caixa.top + caixa.height / 2)
        .find(el => !header.contains(el));
    header.classList.toggle('sobre-escuro', Boolean(atras && atras.closest(SECOES_ESCURAS)));
}

// O normal: um IntersectionObserver vigia uma linha de 1px na altura do meio do header
// e avisa quando uma seção escura entra ou sai dela, sem custo nenhum durante a rolagem
let observadorTema = null;
function montarObservadorTema() {
    observadorTema?.disconnect();
    const caixa = header.getBoundingClientRect();
    const meio = Math.round(caixa.top + caixa.height / 2);
    const escurasAtras = new Set();
    observadorTema = new IntersectionObserver((entries) => {
        entries.forEach(e => (e.isIntersecting ? escurasAtras.add(e.target) : escurasAtras.delete(e.target)));
        header.classList.toggle('sobre-escuro', escurasAtras.size > 0);
    }, { rootMargin: `-${meio}px 0px -${Math.max(0, window.innerHeight - meio - 1)}px 0px` });
    document.querySelectorAll(SECOES_ESCURAS).forEach(secao => observadorTema.observe(secao));
}
if (header && temObserver) {
    montarObservadorTema();
    window.addEventListener('resize', montarObservadorTema);
}

// Cabeçalho, barra de progresso e botão "voltar ao topo"

const barraProgresso = document.createElement('div');
barraProgresso.className = 'barra-progresso';
barraProgresso.setAttribute('aria-hidden', 'true');
document.body.prepend(barraProgresso);

const botaoTopo = document.createElement('button');
botaoTopo.type = 'button';
botaoTopo.className = 'botao-topo';
botaoTopo.setAttribute('aria-label', 'Voltar ao topo');
botaoTopo.innerHTML = '<i class="fa-solid fa-chevron-up" aria-hidden="true"></i>';
botaoTopo.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduzirMovimento ? 'auto' : 'smooth' }));
document.body.appendChild(botaoTopo);

let rolagemAgendada = false;
function aoRolar() {
    rolagemAgendada = false;
    const rolado = window.scrollY;
    const total = document.documentElement.scrollHeight - window.innerHeight;
    // scaleX em vez de width: só a GPU trabalha, sem recalcular o layout a cada quadro
    barraProgresso.style.transform = `scaleX(${total > 0 ? rolado / total : 0})`;
    if (header) {
        header.classList.toggle('rolou', rolado > 40);
        if (!temObserver) atualizarTemaHeader();
    }
    botaoTopo.classList.toggle('visivel', rolado > 600);
    atualizarLinkAtivo();
}
function agendarRolagem() {
    if (!rolagemAgendada) {
        rolagemAgendada = true;
        requestAnimationFrame(aoRolar);
    }
}
window.addEventListener('scroll', agendarRolagem, { passive: true });
window.addEventListener('resize', () => {
    moverIndicador();
    agendarRolagem();
});
requestAnimationFrame(() => {
    aoRolar();
    moverIndicador();
});
document.fonts.ready.then(moverIndicador);

// Próximo culto (usa os data-attributes dos cards da programação)

function formatarHora(hora) {
    const [h, m] = hora.split(':');
    return m === '00' ? `${Number(h)}h` : `${Number(h)}h${m}`;
}

const DURACAO_CULTO_MS = 2 * 60 * 60 * 1000;

// Próxima data de um card de culto (usa data-dia e data-hora). Se o culto está
// acontecendo agora, devolve o início dele.
// "Agora" no relógio de Brasília (a igreja fica lá): quem abre o site com o celular em
// outro fuso continua vendo "hoje", "amanhã" e "acontecendo agora" certos. Devolve uma
// data cujos campos locais (getDay, getHours...) são os de Brasília, igual aos cards.
function agoraEmBrasilia() {
    try {
        const p = {};
        new Intl.DateTimeFormat('en-US', {
            timeZone: 'America/Sao_Paulo', hourCycle: 'h23', year: 'numeric', month: 'numeric',
            day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric'
        }).formatToParts(new Date()).forEach(({ type, value }) => { p[type] = Number(value); });
        return new Date(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    } catch {
        return new Date();
    }
}

function proximaOcorrencia(card, agora = agoraEmBrasilia()) {
    const [h, m] = card.dataset.hora.split(':').map(Number);
    const inicio = new Date(agora);
    inicio.setHours(h, m, 0, 0);
    inicio.setDate(inicio.getDate() + ((Number(card.dataset.dia) - agora.getDay() + 7) % 7));
    if (inicio.getTime() + DURACAO_CULTO_MS <= agora.getTime()) inicio.setDate(inicio.getDate() + 7);
    return inicio;
}

// Próxima vez que o culto COMEÇA (pula o que já está acontecendo): para planejar e lembrar
function proximoInicio(card, agora = agoraEmBrasilia()) {
    const inicio = proximaOcorrencia(card, agora);
    if (inicio <= agora) inicio.setDate(inicio.getDate() + 7);
    return inicio;
}

// Título (h4) do card de evento que começa exatamente nesse dia e hora, se houver
function eventoNoHorario(inicio) {
    for (const el of document.querySelectorAll('.eventos-grid[data-data]')) {
        const [a, m, d] = el.dataset.data.split('-').map(Number);
        const hora = (el.querySelector('.horario p')?.textContent || '').match(/(\d{1,2})h(\d{2})?/);
        if (!hora) continue;
        const comeco = new Date(a, m - 1, d, Number(hora[1]), Number(hora[2] || 0));
        if (comeco.getTime() === inicio.getTime()) return el.querySelector('.textos h4')?.textContent.replace(/\s+/g, ' ').trim() || null;
    }
    return null;
}

function atualizarProximoCulto() {
    const faixa = document.getElementById('proximo-culto');
    const cards = [...document.querySelectorAll('.cultos-grid[data-dia]')];
    if (!faixa || !cards.length) return;

    const dias = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
    const agora = agoraEmBrasilia();

    const proximos = cards.map(card => ({ card, inicio: proximaOcorrencia(card, agora) }))
        .sort((a, b) => a.inicio - b.inicio);

    const { card, inicio } = proximos[0];
    // Evento especial no mesmo dia e horário do culto (ex.: Cantata de Natal no lugar do
    // Culto da Família): o chip mostra o nome do evento
    const nome = eventoNoHorario(inicio) || card.dataset.nome;
    const hora = formatarHora(card.dataset.hora);
    const diasAte = Math.round((new Date(inicio).setHours(0, 0, 0, 0) - new Date(agora).setHours(0, 0, 0, 0)) / 86400000);

    let texto;
    if (inicio <= agora) texto = `Acontecendo agora: ${nome}`;
    else if (diasAte === 0) texto = `Hoje às ${hora} · ${nome}`;
    else if (diasAte === 1) texto = `Amanhã às ${hora} · ${nome}`;
    else texto = `Próximo culto: ${dias[inicio.getDay()]} às ${hora} · ${nome}`;

    faixa.textContent = texto;
    faixa.classList.remove('aguardando');
    cards.forEach(c => c.classList.toggle('proximo', c === card));
}

atualizarProximoCulto();
setInterval(atualizarProximoCulto, 60000);

// Agenda: esconde eventos que já passaram e ordena por data

(function organizarEventos() {
    const container = document.querySelector('.eventos-container');
    const vazio = document.getElementById('eventos-vazio');
    if (!container) return;

    const agora = agoraEmBrasilia();
    const eventos = [...container.querySelectorAll('.eventos-grid[data-data]')].map(el => {
        const [a, m, d] = el.dataset.data.split('-').map(Number);
        // Com horário ("19h30"), o evento sai da agenda 3h depois de começar; sem horário,
        // no fim do dia. Evento de vários dias usa data-data-fim="AAAA-MM-DD"
        const hora = (el.querySelector('.horario p')?.textContent || '').match(/(\d{1,2})h(\d{2})?/);
        let fim = hora
            ? new Date(a, m - 1, d, Number(hora[1]) + 3, Number(hora[2] || 0))
            : new Date(a, m - 1, d, 23, 59, 59);
        if (el.dataset.dataFim) {
            const [af, mf, df] = el.dataset.dataFim.split('-').map(Number);
            fim = new Date(af, mf - 1, df, 23, 59, 59);
        }
        return { el, inicio: new Date(a, m - 1, d), fim };
    });

    eventos.sort((x, y) => x.inicio - y.inicio).forEach(({ el }) => container.appendChild(el));

    let restantes = 0;
    eventos.forEach(({ el, fim }) => {
        const passou = fim < agora;
        el.hidden = passou;
        if (!passou) restantes++;
    });

    // O aviso "Em breve" já vem visível no HTML (é o que aparece sem JS quando a agenda está vazia)
    container.hidden = !restantes;
    if (vazio) vazio.hidden = restantes > 0;
})();

// Versículo do dia (muda automaticamente a cada dia)

(function versiculoDoDia() {
    const botao = document.getElementById('versiculo-botao');
    const lista = window.VERSICULOS;
    if (!botao || !lista || !lista.length) return;

    const conteudo = document.getElementById('versiculo-texto');
    const frase = document.getElementById('versiculo-frase');
    const ref = document.getElementById('versiculo-ref');
    const hoje = new Date();
    const chaveHoje = `${hoje.getFullYear()}-${hoje.getMonth() + 1}-${hoje.getDate()}`;
    const CHAVE = 'iejb-versiculo-aberto';

    const mdc = (a, b) => (b ? mdc(b, a % b) : a);
    let passo = 7;
    while (mdc(passo, lista.length) !== 1) passo++;
    const numeroDoDia = Math.floor(Date.UTC(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()) / 86400000);
    const versiculo = lista[(numeroDoDia * passo) % lista.length];

    frase.textContent = `“${versiculo.texto}”`;
    ref.textContent = `— ${versiculo.ref}`;
    const textoCompartilhar = `“${versiculo.texto}” — ${versiculo.ref}\n\nIEJB · https://iejb.com.br`;
    document.getElementById('versiculo-whatsapp').href = `https://wa.me/?text=${encodeURIComponent(textoCompartilhar)}`;
    document.getElementById('versiculo-copiar').addEventListener('click', () => copiarTexto(textoCompartilhar, 'Versículo copiado!'));

    const sequencia = document.getElementById('versiculo-sequencia');
    const CHAVE_SEQ = 'iejb-versiculo-sequencia';
    const nomeDia = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

    // Dias seguidos abrindo o versículo (guardado só neste navegador)
    const registrarSequencia = () => {
        let dados = { ultimo: '', total: 0 };
        try { dados = JSON.parse(localStorage.getItem(CHAVE_SEQ)) || dados; } catch { /* modo privado */ }
        if (dados.ultimo !== chaveHoje) {
            const ontem = new Date(hoje);
            ontem.setDate(ontem.getDate() - 1);
            dados = { ultimo: chaveHoje, total: dados.ultimo === nomeDia(ontem) ? dados.total + 1 : 1 };
            try { localStorage.setItem(CHAVE_SEQ, JSON.stringify(dados)); } catch { /* modo privado */ }
        }
        if (sequencia && dados.total > 1) {
            sequencia.innerHTML = `<i class="fa-solid fa-fire" aria-hidden="true"></i>${dados.total} dias seguidos com a Palavra`;
            sequencia.hidden = false;
        }
    };

    const abrir = (animar) => {
        conteudo.hidden = false;
        if (animar) conteudo.classList.add('animar');
        botao.hidden = true;
        botao.setAttribute('aria-expanded', 'true');
        registrarSequencia();
    };

    let jaAberto = false;
    try { jaAberto = localStorage.getItem(CHAVE) === chaveHoje; } catch { /* modo privado */ }
    if (jaAberto) abrir(false);

    botao.addEventListener('click', () => {
        // Página aberta desde ontem: recarrega para mostrar (e registrar) o versículo de hoje
        if (nomeDia(new Date()) !== chaveHoje) { location.reload(); return; }
        abrir(!reduzirMovimento);
        frase.focus();
        try { localStorage.setItem(CHAVE, chaveHoje); } catch { /* modo privado */ }
    });

    // Imagem para Stories/WhatsApp
    const botaoImagem = document.getElementById('versiculo-imagem');
    if (botaoImagem) {
        botaoImagem.addEventListener('click', async () => {
            botaoImagem.disabled = true;
            try {
                const blob = await gerarImagemVersiculo(versiculo);
                const arquivo = new File([blob], 'versiculo-do-dia-iejb.png', { type: 'image/png' });
                if (navigator.canShare && navigator.canShare({ files: [arquivo] })) {
                    await navigator.share({ files: [arquivo], text: 'Versículo do dia · IEJB' });
                } else {
                    const link = document.createElement('a');
                    link.href = URL.createObjectURL(blob);
                    link.download = arquivo.name;
                    link.click();
                    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
                    mostrarToast('Imagem salva!');
                }
            } catch (erro) {
                if (erro.name !== 'AbortError') mostrarToast('Não foi possível gerar a imagem.');
            } finally {
                botaoImagem.disabled = false;
            }
        });
    }
})();

async function gerarImagemVersiculo(versiculo) {
    const L = 1080, A = 1920;
    const canvas = document.createElement('canvas');
    canvas.width = L;
    canvas.height = A;
    const ctx = canvas.getContext('2d');

    const FONTE_SISTEMA = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    try {
        await document.fonts.load('italic 400 56px "Fraunces"');
    } catch { /* usa fonte padrão */ }

    const fundo = ctx.createLinearGradient(0, 0, 0, A);
    fundo.addColorStop(0, '#8F0D0B');
    fundo.addColorStop(1, '#3a0504');
    ctx.fillStyle = fundo;
    ctx.fillRect(0, 0, L, A);

    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = `500 34px ${FONTE_SISTEMA}`;
    ctx.fillText('PALAVRA PARA HOJE', L / 2, 330);

    // Quebra o texto em linhas e reduz a fonte até caber
    const larguraMax = L - 200;
    let tamanho = 68;
    let linhas;
    do {
        ctx.font = `italic 400 ${tamanho}px "Fraunces", serif`;
        linhas = [];
        let atual = '';
        `“${versiculo.texto}”`.split(' ').forEach(palavra => {
            const teste = atual ? `${atual} ${palavra}` : palavra;
            if (ctx.measureText(teste).width > larguraMax && atual) {
                linhas.push(atual);
                atual = palavra;
            } else {
                atual = teste;
            }
        });
        linhas.push(atual);
        tamanho -= 3;
    } while (linhas.length * (tamanho + 3) * 1.4 > 880 && tamanho > 30);

    const alturaLinha = (tamanho + 3) * 1.4;
    let y = (A - linhas.length * alturaLinha) / 2 + alturaLinha / 2;
    ctx.fillStyle = '#ffffff';
    linhas.forEach(linha => {
        ctx.fillText(linha, L / 2, y);
        y += alturaLinha;
    });

    ctx.fillStyle = '#f2b8b5';
    ctx.font = `600 44px ${FONTE_SISTEMA}`;
    ctx.fillText(`— ${versiculo.ref}`, L / 2, y + 40);

    try {
        const logo = new Image();
        logo.src = (document.querySelector('script[src*="script.js"]')?.src || location.href).replace(/script\/[^/]*$/, 'images/logo-iejb-pequeno.png');
        await logo.decode();
        const h = 150;
        ctx.drawImage(logo, L / 2 - (logo.width * h / logo.height) / 2, 1500, logo.width * h / logo.height, h);
    } catch { /* sem logo */ }

    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = `400 32px ${FONTE_SISTEMA}`;
    ctx.fillText('IEJB · iejb.com.br', L / 2, 1720);

    return new Promise((resolve, reject) => canvas.toBlob(b => (b ? resolve(b) : reject(new Error('canvas'))), 'image/png'));
}

// Lightbox da galeria

(function lightbox() {
    const imagens = [...document.querySelectorAll('.galeria-item img, .album-fotos img, .linha-tempo-fotos img')];
    if (!imagens.length) return;

    // Na página da galeria as fotos estão em álbuns (data-album): o visualizador mostra
    // o nome do álbum e "3 de 6", e ganha o modo apresentação
    const albumDe = (img) => img.closest('[data-album]');
    const temAlbuns = imagens.some(albumDe);
    const INTERVALO = 4500;

    const overlay = document.createElement('div');
    overlay.className = 'lightbox';
    overlay.hidden = true;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Visualizador de fotos');
    overlay.innerHTML = `
        <button type="button" class="lightbox-fechar" aria-label="Fechar"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
        ${temAlbuns ? `<button type="button" class="lightbox-play" aria-pressed="false"><i class="fa-solid fa-play" aria-hidden="true"></i><span>Apresentação</span></button>
        <div class="lightbox-progresso" aria-hidden="true"><span></span></div>` : ''}
        <button type="button" class="lightbox-nav lightbox-anterior" aria-label="Foto anterior"><i class="fa-solid fa-chevron-left" aria-hidden="true"></i></button>
        <figure>
            <img alt="">
            <figcaption hidden><span class="lightbox-album"></span> <span class="lightbox-contador"></span></figcaption>
        </figure>
        <p class="sr-only" aria-live="polite"></p>
        <button type="button" class="lightbox-nav lightbox-proxima" aria-label="Próxima foto"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>`;
    document.body.appendChild(overlay);

    const foto = overlay.querySelector('figure img');
    const legenda = overlay.querySelector('figcaption');
    const posicao = overlay.querySelector('[aria-live]');
    const botaoFechar = overlay.querySelector('.lightbox-fechar');
    const botaoPlay = overlay.querySelector('.lightbox-play');
    const progresso = overlay.querySelector('.lightbox-progresso');
    let atual = 0;
    let abertoPor = null;
    let timer = null;

    const mostrar = (i) => {
        atual = (i + imagens.length) % imagens.length;
        const img = imagens[atual];
        // img.src é sempre a foto grande; currentSrc seria a miniatura escolhida pelo srcset
        foto.src = img.src;
        foto.alt = img.alt;

        const album = albumDe(img);
        if (album) {
            const doAlbum = imagens.filter(outra => albumDe(outra) === album);
            const n = doAlbum.indexOf(img) + 1;
            legenda.querySelector('.lightbox-album').textContent = album.dataset.album;
            legenda.querySelector('.lightbox-contador').textContent = `${n} de ${doAlbum.length}`;
            posicao.textContent = `${album.dataset.album}, foto ${n} de ${doAlbum.length}: ${img.alt}`;
        } else {
            posicao.textContent = `Foto ${atual + 1} de ${imagens.length}: ${img.alt}`;
        }
        legenda.hidden = !album;

        foto.classList.remove('trocando');
        if (!overlay.hidden) {
            void foto.offsetWidth; // força o navegador a reiniciar a animação de troca
            foto.classList.add('trocando');
        }
        [atual + 1, atual - 1].forEach(n => {
            new Image().src = imagens[(n + imagens.length) % imagens.length].src;
        });
        if (timer) agendar();
    };

    // Modo apresentação: passa sozinho a cada INTERVALO, atravessando os álbuns.
    // Qualquer troca manual recomeça a contagem (mostrar chama agendar de novo)
    const agendar = () => {
        clearTimeout(timer);
        timer = setTimeout(() => mostrar(atual + 1), INTERVALO);
        progresso.classList.remove('andando');
        void progresso.offsetWidth;
        progresso.classList.add('andando');
    };

    const tocar = (ligar) => {
        if (!botaoPlay) return;
        clearTimeout(timer);
        timer = null;
        progresso.classList.remove('andando');
        botaoPlay.setAttribute('aria-pressed', String(ligar));
        botaoPlay.querySelector('i').className = `fa-solid fa-${ligar ? 'pause' : 'play'}`;
        botaoPlay.querySelector('span').textContent = ligar ? 'Pausar' : 'Apresentação';
        overlay.classList.toggle('tocando', ligar);
        if (ligar) agendar();
    };

    const abrir = (i, origem, apresentacao = false) => {
        abertoPor = origem;
        overlay.hidden = false;
        mostrar(i);
        // overflow no <html>: com o overflow-x: clip do html, o do body não trava a rolagem
        document.documentElement.classList.add('lightbox-aberto');
        tocar(apresentacao);
        (apresentacao ? botaoPlay : botaoFechar).focus();
    };

    const fechar = () => {
        tocar(false);
        overlay.hidden = true;
        document.documentElement.classList.remove('lightbox-aberto');
        if (abertoPor) abertoPor.focus();
    };

    imagens.forEach((img, i) => {
        img.classList.add('lightbox-alvo');
        img.tabIndex = 0;
        img.setAttribute('role', 'button');
        img.setAttribute('aria-haspopup', 'dialog');
        img.addEventListener('click', () => abrir(i, img));
        img.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                abrir(i, img);
            }
        });
    });

    // "Ver em apresentação" de cada álbum: abre na primeira foto dele, já tocando
    document.querySelectorAll('[data-apresentar]').forEach(botao => {
        botao.addEventListener('click', () => {
            const inicio = imagens.findIndex(img => albumDe(img) === botao.closest('[data-album]'));
            if (inicio >= 0) abrir(inicio, botao, true);
        });
    });

    botaoFechar.addEventListener('click', fechar);
    if (botaoPlay) botaoPlay.addEventListener('click', () => tocar(!timer));
    overlay.querySelector('.lightbox-anterior').addEventListener('click', () => mostrar(atual - 1));
    overlay.querySelector('.lightbox-proxima').addEventListener('click', () => mostrar(atual + 1));
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay || e.target.tagName === 'FIGURE') fechar();
    });

    // Aba escondida (trocou de app, bloqueou a tela): pausa a apresentação
    document.addEventListener('visibilitychange', () => {
        if (document.hidden && timer) tocar(false);
    });

    document.addEventListener('keydown', (e) => {
        if (overlay.hidden) return;
        if (e.key === 'Escape') fechar();
        else if (e.key === 'ArrowLeft') mostrar(atual - 1);
        else if (e.key === 'ArrowRight') mostrar(atual + 1);
        else if (e.key === 'Tab') {
            const focaveis = [...overlay.querySelectorAll('button')];
            const primeiro = focaveis[0];
            const ultimo = focaveis[focaveis.length - 1];
            if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo.focus(); }
            else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
        }
    });

    let inicioX = 0;
    overlay.addEventListener('touchstart', (e) => { inicioX = e.changedTouches[0].clientX; }, { passive: true });
    overlay.addEventListener('touchend', (e) => {
        const dx = e.changedTouches[0].clientX - inicioX;
        if (Math.abs(dx) > 50) mostrar(atual + (dx < 0 ? 1 : -1));
    }, { passive: true });
})();

// Índice de álbuns (galeria): acende o álbum que está no meio da tela e rola a
// faixa de botões para ele continuar visível no celular

(function indiceAlbuns() {
    const indice = document.querySelector('.albuns-indice');
    if (!indice || !temObserver) return;
    const faixa = indice.querySelector('ul');
    const links = new Map([...indice.querySelectorAll('a')].map(a => [a.hash.slice(1), a]));

    const acender = (id) => {
        links.forEach((a, chave) => {
            if (chave === id) a.setAttribute('aria-current', 'true');
            else a.removeAttribute('aria-current');
        });
        const ativo = links.get(id);
        if (!ativo) return;
        const alvo = ativo.offsetLeft - (faixa.clientWidth - ativo.offsetWidth) / 2;
        faixa.scrollTo({ left: alvo, behavior: reduzirMovimento ? 'auto' : 'smooth' });
    };

    const observador = new IntersectionObserver((entradas) => {
        entradas.forEach(entrada => { if (entrada.isIntersecting) acender(entrada.target.id); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach((_, id) => {
        const album = document.getElementById(id);
        if (album) observador.observe(album);
    });
})();

// Copiar endereço

const botaoEndereco = document.getElementById('copiar-endereco');
if (botaoEndereco) {
    botaoEndereco.addEventListener('click', () => copiarTexto(botaoEndereco.dataset.endereco, 'Endereço copiado!'));
}

// Depoimentos

document.addEventListener("DOMContentLoaded", () => {
    const paragrafos = document.querySelectorAll('.depoimentos .depoimentos-container .depoimentos-grid p:not(.autor)');

    // Sem animação (movimento reduzido, alto contraste ou navegador antigo): mantém o texto completo
    if (reduzirMovimento || !temObserver || window.matchMedia('(forced-colors: active)').matches) {
        paragrafos.forEach(p => p.classList.add('digitado'));
        return;
    }

    // Guarda o texto original de cada parágrafo. A cópia .texto-molde fica transparente
    // (reserva o tamanho do card e é a que o leitor de tela lê inteira); a animação
    // digita por cima, numa cópia visual que os leitores ignoram (aria-hidden)
    paragrafos.forEach(p => {
        p.dataset.textoCompleto = p.textContent.replace(/\s+/g, ' ').trim();
        const leitor = document.createElement('span');
        leitor.className = 'texto-molde';
        leitor.textContent = p.dataset.textoCompleto;
        const visual = document.createElement('span');
        visual.className = 'digitando';
        visual.setAttribute('aria-hidden', 'true');
        p.replaceChildren(leitor, visual);
    });

    // Efeito de digitar. Conta pelo relógio (22ms por letra), não por quantas vezes rodou:
    // num celular lento a velocidade é a mesma, só pula letras em vez de atrasar. E só
    // repinta a cada 3 letras, num único nó de texto, para não ocupar o processador
    function digitarTexto(elemento) {
        const texto = elemento.dataset.textoCompleto;
        const no = document.createTextNode('');
        elemento.querySelector('.digitando').replaceChildren(no);
        const inicio = performance.now();
        let escritas = 0;

        function quadro(agora) {
            const alvo = Math.min(texto.length, Math.floor((agora - inicio) / 22));
            if (alvo - escritas >= 3 || (alvo === texto.length && alvo !== escritas)) {
                escritas = alvo;
                no.nodeValue = texto.slice(0, escritas);
            }
            if (escritas < texto.length) requestAnimationFrame(quadro);
            else elemento.classList.add('digitado'); // Some com o cursor no final
        }
        requestAnimationFrame(quadro);
    }

    // Observer para detectar quando a seção aparece na tela
    const observer = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                // Quando o card aparece, dispara a digitação
                digitarTexto(entry.target);
                observer.unobserve(entry.target); // Para de observar para não repetir o efeito
            }
        });
    }, { threshold: 0.5 }); // Dispara quando 50% do card estiver visível

    // Ativa o observador em cada parágrafo
    paragrafos.forEach(p => observer.observe(p));
});

// Contador "X anos de história" (calculado pelo ano atual)

(function contadorAnos() {
    const el = document.getElementById('historia-anos');
    if (!el) return;
    const anos = new Date().getFullYear() - Number(el.dataset.desde);
    el.textContent = anos;
    if (reduzirMovimento || !temObserver) return;

    // Mesmo truque dos depoimentos: cópia escondida com o texto final para o leitor de tela,
    // e a contagem animada só na parte visual (aria-hidden)
    const paragrafo = el.parentElement;
    const leitor = document.createElement('span');
    leitor.className = 'sr-only';
    leitor.textContent = paragrafo.textContent.replace(/\s+/g, ' ').trim();
    const visual = document.createElement('span');
    visual.setAttribute('aria-hidden', 'true');
    visual.append(...paragrafo.childNodes);
    paragrafo.append(visual, leitor);
    window.addEventListener('beforeprint', () => { el.textContent = anos; });

    el.textContent = '0';
    const iniciar = new IntersectionObserver((entries, obs) => {
        if (!entries[0].isIntersecting) return;
        obs.disconnect();
        const inicio = performance.now();
        const passo = (agora) => {
            const progresso = Math.min((agora - inicio) / 1500, 1);
            el.textContent = Math.round(anos * (1 - Math.pow(1 - progresso, 3)));
            if (progresso < 1) requestAnimationFrame(passo);
        };
        requestAnimationFrame(passo);
    }, { threshold: 0.6 });
    iniciar.observe(el);
})();

// Instalação / uso offline (PWA)

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => {
        const base = new URL('../', document.currentScript?.src || document.querySelector('script[src*="script.js"]').src);
        navigator.serviceWorker.register(new URL('sw.js', base), { scope: base.pathname }).catch(() => { });
    });
}

// Linhas justificadas dos álbuns (galeria): o CSS já monta as linhas sozinho, mas a
// última pode sobrar com uma foto órfã. Aqui testamos alturas de linha perto da ideal
// e ficamos com a que deixa a última linha mais cheia. Se ela fechar quase inteira,
// .fecha deixa a última linha esticar até a borda também

(function balancearAlbuns() {
    const albuns = [...document.querySelectorAll('.album-fotos')];
    if (!albuns.length || !('ResizeObserver' in window)) return;

    const balancear = (album) => {
        const fotos = [...album.querySelectorAll('img')];
        const largura = album.clientWidth;
        if (!largura || fotos.length < 2) return;
        album.style.removeProperty('--altura');
        album.classList.remove('fecha');
        const estilo = getComputedStyle(album);
        const ideal = parseFloat(estilo.getPropertyValue('--altura')) || 250;
        const vao = parseFloat(estilo.columnGap) || 0;
        const proporcoes = fotos.map(img => parseFloat(img.style.getPropertyValue('--r')) || 1);

        // Simula a quebra de linha do flex para uma altura h e devolve o quanto a
        // última linha ocupa (0 a 1)
        const ultimaLinha = (h) => {
            let linha = 0;
            proporcoes.forEach(r => {
                const w = r * h;
                linha = linha && linha + vao + w > largura ? w : linha + (linha ? vao : 0) + w;
            });
            return linha / largura;
        };

        let melhor = { h: ideal, nota: -Infinity };
        for (let h = ideal * 0.8; h <= ideal * 1.25; h += 2) {
            const cheia = Math.min(ultimaLinha(h), 1);
            const nota = cheia - Math.abs(h - ideal) / ideal * 0.6;
            if (nota > melhor.nota) melhor = { h, nota, cheia };
        }
        album.style.setProperty('--altura', `${melhor.h.toFixed(1)}px`);
        album.classList.toggle('fecha', melhor.cheia > 0.82);
    };

    const observador = new ResizeObserver(entradas => entradas.forEach(e => balancear(e.target)));
    albuns.forEach(album => observador.observe(album));
})();

// Holofote e botões magnéticos: só com mouse (no toque não existe um ponteiro para seguir).
// O holofote é uma luz que acompanha o cursor dentro dos cards de culto e de evento; os
// botões principais "puxam" um pouco na direção do cursor e voltam com mola ao sair.
// Tudo por variáveis CSS (--luz-x/--luz-y, --mx/--my): o desenho fica no style.css.

(function interacoesComMouse() {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    document.querySelectorAll('.cultos-grid, .eventos-grid').forEach(card => {
        card.addEventListener('pointermove', e => {
            const r = card.getBoundingClientRect();
            card.style.setProperty('--luz-x', `${e.clientX - r.left}px`);
            card.style.setProperty('--luz-y', `${e.clientY - r.top}px`);
        });
    });

    document.querySelectorAll('.btn-sou-novo, .btn-ver-cultos, .btn-galeria, header p a, .tem-duvidas a').forEach(botao => {
        botao.classList.add('magnetico');
        botao.addEventListener('pointermove', e => {
            const r = botao.getBoundingClientRect();
            botao.style.setProperty('--mx', `${((e.clientX - r.left) / r.width - 0.5) * 14}px`);
            botao.style.setProperty('--my', `${((e.clientY - r.top) / r.height - 0.5) * 10}px`);
        });
        botao.addEventListener('pointerleave', () => {
            botao.style.removeProperty('--mx');
            botao.style.removeProperty('--my');
        });
    });
})();

// "Nossa História" presa na tela: a seção fica fixa (sticky) enquanto a rolagem avança
// pelos capítulos. À esquerda o marco troca como um letreiro (data-marco de cada <li>),
// com contador e trilho de progresso; à direita entra o capítulo da vez. Sem JS (ou na
// impressão) a lista continua como sempre. A rolagem só lê scrollY: as medidas do palco
// ficam guardadas e são refeitas quando a página muda de tamanho.

(function historiaPresa() {
    const secao = document.getElementById('historia');
    const lista = secao?.querySelector('.linha-tempo');
    const passos = lista ? [...lista.children] : [];
    if (!temObserver || passos.length < 2) return;

    const criar = (classe, tag = 'div') => {
        const el = document.createElement(tag);
        el.className = classe;
        return el;
    };
    const palco = criar('historia-palco');
    const fixa = criar('historia-fixa');
    const lado = criar('historia-lado');
    lado.setAttribute('aria-hidden', 'true');
    const marcos = criar('historia-marcos');
    passos.forEach(li => {
        const marco = criar('marco', 'span');
        const texto = document.createElement('span');
        texto.textContent = li.dataset.marco || '';
        marco.append(texto);
        marcos.append(marco);
    });
    const contador = criar('historia-contador', 'p');
    const atualTexto = document.createElement('span');
    const dois = n => String(n).padStart(2, '0');
    contador.append(atualTexto, ` / ${dois(passos.length)}`);
    const trilho = criar('historia-trilho');
    trilho.append(document.createElement('span'));
    lado.append(marcos, contador, trilho);

    lista.before(palco);
    fixa.append(lado, lista);
    palco.append(fixa);
    passos.forEach(li => li.classList.remove('reveal'));
    secao.classList.add('presa');
    secao.style.setProperty('--passos', passos.length);

    let topo = 0;
    let percurso = 1;
    let atual = -1;
    const medir = () => {
        topo = palco.getBoundingClientRect().top + window.scrollY;
        percurso = Math.max(palco.offsetHeight - window.innerHeight, 1);
    };
    const atualizar = () => {
        const p = Math.min(Math.max((window.scrollY - topo) / percurso, 0), 1);
        fixa.style.setProperty('--progresso', p.toFixed(4));
        const i = Math.min(passos.length - 1, Math.floor(p * passos.length));
        if (i === atual) return;
        atual = i;
        [passos, [...marcos.children]].forEach(grupo => grupo.forEach((el, k) => {
            el.classList.toggle('ativo', k === i);
            el.classList.toggle('passou', k < i);
        }));
        atualTexto.textContent = dois(i + 1);
    };

    let agendado = false;
    window.addEventListener('scroll', () => {
        if (agendado) return;
        agendado = true;
        requestAnimationFrame(() => { agendado = false; atualizar(); });
    }, { passive: true });
    // Fotos carregando acima, fontes e o resize mudam onde o palco começa
    new ResizeObserver(() => { medir(); atualizar(); }).observe(document.body);
    medir();
    atualizar();

    // Tab num link/foto de um capítulo escondido: rola até ele ficar ativo
    lista.addEventListener('focusin', e => {
        const k = passos.findIndex(li => li.contains(e.target));
        if (k < 0 || k === atual) return;
        window.scrollTo({ top: topo + ((k + 0.5) / passos.length) * percurso, behavior: 'instant' });
    });
})();

// Links de âncora da navbar e dos botões da hero: rolagem com easing feita aqui, em vez de
// depender do scroll-behavior do navegador (que sai "seco" em alguns aparelhos e distâncias
// longas, como a hero alta). Duração cresce com a distância; tocar/rolar/teclar cancela.

(function rolagemSuave() {
    document.querySelectorAll('header a[href^="#"], .hero .buttons a[href^="#"]').forEach(link => {
        link.addEventListener('click', e => {
            const id = link.getAttribute('href').slice(1);
            const alvo = id && document.getElementById(id);
            if (!alvo || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
            e.preventDefault();
            const de = window.scrollY;
            const folga = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
            const para = Math.max(0, Math.min(alvo.getBoundingClientRect().top + de - folga,
                document.documentElement.scrollHeight - window.innerHeight));
            const duracao = Math.min(1300, 550 + Math.abs(para - de) * 0.08);
            const inicio = performance.now();
            let cancelado = false;
            const cancelar = () => { cancelado = true; };
            ['wheel', 'touchstart', 'keydown'].forEach(t => window.addEventListener(t, cancelar, { once: true, passive: true }));
            const passo = agora => {
                if (cancelado) return;
                const t = Math.min((agora - inicio) / duracao, 1);
                const ease = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
                window.scrollTo({ top: de + (para - de) * ease, behavior: 'instant' });
                if (t < 1) requestAnimationFrame(passo);
                else {
                    history.pushState(null, '', `#${id}`);
                    if (!alvo.hasAttribute('tabindex')) alvo.setAttribute('tabindex', '-1');
                    alvo.focus({ preventScroll: true });
                }
            };
            requestAnimationFrame(passo);
        });
    });
})();

// Hero imersiva: a hero fica presa (sticky) dentro do .hero-palco, que é alto, e a rolagem
// vira --p (0 a 1). A foto começa na penumbra e uma luz a revela: segue o mouse (--luz-x/y),
// e no toque anda com a rolagem. --luz-r é o raio da luz e abre até iluminar a sala toda.
// --hx/--hy (-1 a 1) dão a profundidade: foto e texto se mexem em sentidos opostos.
// O desenho fica no style.css; aqui só números. Sem JS (ou no modo leve) a hero é a foto
// inteira e acesa. O laço de quadros para sozinho quando a luz alcança o alvo.

(function heroImersiva() {
    const palco = document.querySelector('.hero');
    const hero = palco?.querySelector('.hero-palco');
    if (!hero || !temObserver) return;

    const leve = document.documentElement.classList.contains('leve');
    const mouse = window.matchMedia('(hover: hover) and (pointer: fine)');
    const limite = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
    const atual = { x: 0.64, y: 0.5, r: 0, hx: 0, hy: 0 };
    const alvo = { x: 0.64, y: 0.5, hx: 0, hy: 0 };
    let p = 0;
    let rodando = false;
    let fase = '';

    const raioAlvo = () => {
        const w = window.innerWidth, h = window.innerHeight;
        const base = Math.max(w, h) * 0.36;
        const aberta = Math.hypot(w, h) * 1.1;
        if (leve) return aberta;
        const q = limite(p / 0.75);
        return base + (1 - (1 - q) ** 3) * (aberta - base);
    };

    const desenhar = () => {
        const w = window.innerWidth, h = window.innerHeight;
        hero.style.setProperty('--luz-x', `${(atual.x * w).toFixed(1)}px`);
        hero.style.setProperty('--luz-y', `${(atual.y * h).toFixed(1)}px`);
        hero.style.setProperty('--luz-r', `${atual.r.toFixed(1)}px`);
        hero.style.setProperty('--hx', atual.hx.toFixed(3));
        hero.style.setProperty('--hy', atual.hy.toFixed(3));
    };

    const quadro = () => {
        const r = raioAlvo();
        const passo = (k, a, b) => { atual[k] += (b - atual[k]) * a; };
        passo('x', 0.12, alvo.x); passo('y', 0.12, alvo.y);
        passo('hx', 0.08, alvo.hx); passo('hy', 0.08, alvo.hy);
        passo('r', 0.07, r);
        desenhar();
        const parado = Math.abs(atual.r - r) < 0.5 && Math.abs(atual.x - alvo.x) < 0.0005
            && Math.abs(atual.y - alvo.y) < 0.0005 && Math.abs(atual.hx - alvo.hx) < 0.001
            && Math.abs(atual.hy - alvo.hy) < 0.001;
        rodando = !parado;
        if (rodando) requestAnimationFrame(quadro);
    };
    const acordar = () => { if (!rodando) { rodando = true; requestAnimationFrame(quadro); } };

    const rolagem = () => {
        const percurso = Math.max(palco.offsetHeight - window.innerHeight, 1);
        p = limite(-palco.getBoundingClientRect().top / percurso);
        hero.style.setProperty('--p', p.toFixed(4));
        // No toque não há cursor: a luz passeia pela sala enquanto a página rola
        if (!mouse.matches) { alvo.x = 0.7 - p * 0.35; alvo.y = 0.52 - p * 0.08; }
        const novaFase = p > 0.34 ? 'fora' : 'dentro';
        if (novaFase !== fase) { fase = novaFase; hero.dataset.texto = fase; }
        acordar();
    };

    let agendado = false;
    window.addEventListener('scroll', () => {
        if (agendado) return;
        agendado = true;
        requestAnimationFrame(() => { agendado = false; rolagem(); });
    }, { passive: true });
    window.addEventListener('resize', rolagem);

    if (!leve && mouse.matches) {
        hero.addEventListener('pointermove', e => {
            if (e.pointerType === 'touch') return;
            alvo.x = e.clientX / window.innerWidth;
            alvo.y = e.clientY / window.innerHeight;
            alvo.hx = alvo.x * 2 - 1;
            alvo.hy = alvo.y * 2 - 1;
            acordar();
        });
    }

    // Tab num botão que já saiu de cena: volta ao começo para ele reaparecer
    hero.addEventListener('focusin', e => {
        if (fase === 'fora' && e.target.closest('.textos, .buttons')) {
            window.scrollTo({ top: palco.getBoundingClientRect().top + window.scrollY, behavior: 'instant' });
        }
    });

    if (leve) atual.r = Math.hypot(window.innerWidth, window.innerHeight) * 1.1;
    desenhar();
    palco.classList.add('imersiva');
    rolagem();
})();

// Plano B das animações ligadas à rolagem (Firefox e navegadores sem animation-timeline):
// o CSS de @supports not (animation-timeline: view()) desenha tudo a partir de --p (0 a 1),
// e aqui o --p de cada elemento é calculado pelo quanto ele já atravessou a tela.
// Lê todas as posições primeiro e só depois escreve, para não forçar layout no meio.

(function rolagemSemTimeline() {
    if (!temObserver || CSS.supports('animation-timeline: view()')) return;

    const alvos = [];
    // de/ate: trecho do "cover" (0 = topo do elemento entrando por baixo, 1 = base saindo por cima)
    const registrar = (seletor, de, ate) => document.querySelectorAll(seletor)
        .forEach(el => alvos.push({ el, de, ate, ultimo: -1 }));
    registrar('.galeria-item img, .ministerios .ministerios-container .ministerios-grid .imagem img', 0, 1);
    registrar('.quem-somos .imagem img', 0, 0.6);
    registrar('.quem-somos .imagem', 0, 0.4);
    registrar('.domingo-passos', 0.05, 0.65);
    registrar('.fachada img', 0, 0.45);
    registrar('.brand h2 .palavra', 0.08, 0.55);
    registrar('.galeria, .depoimentos, .domingo', 0, 0.35);
    const quadro = () => {
        const vh = window.innerHeight;
        const caixas = alvos.map(a => a.el.getBoundingClientRect());
        alvos.forEach((a, i) => {
            const r = caixas[i];
            const cover = (vh - r.top) / (vh + r.height);
            const p = Math.round(Math.min(Math.max((cover - a.de) / (a.ate - a.de), 0), 1) * 1000) / 1000;
            if (p === a.ultimo) return;
            a.ultimo = p;
            a.el.style.setProperty('--p', p);
        });
    };

    let agendado = false;
    const agendar = () => {
        if (agendado) return;
        agendado = true;
        requestAnimationFrame(() => { agendado = false; quadro(); });
    };
    window.addEventListener('scroll', agendar, { passive: true });
    window.addEventListener('resize', agendar);
    quadro();
})();
