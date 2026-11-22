<div align="center">

<img src="images/og-iejb.jpg" alt="IEJB · Igreja Evangélica do Jardim Brasil" width="100%">

# IEJB · Site oficial

**Igreja Evangélica do Jardim Brasil**, Araçariguama/SP

[![Site](https://img.shields.io/badge/iejb.com.br-no%20ar-8F0D0B?style=flat-square)](https://iejb.com.br)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![PWA](https://img.shields.io/badge/PWA-5A0FC8?style=flat-square&logo=pwa&logoColor=white)
![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-555?style=flat-square)

[**Acessar o site**](https://iejb.com.br) · [Galeria](https://iejb.com.br/pages/galeria.html) · [Deixar uma avaliação](https://iejb.com.br/avaliar)

</div>

---

## Sobre

O site é a porta de entrada da IEJB na internet. Ele foi pensado para quem **ainda não conhece a igreja**: mostra quem somos, quando são os cultos, como chegar e o que esperar da primeira visita, e ajuda quem já é da igreja a **convidar alguém**.

É um site estático, sem framework e sem etapa de build: HTML, CSS e JavaScript puros, publicado no GitHub Pages com domínio próprio. Os eventos vêm do [IEJB Hub](https://github.com/kaiquednzz/iejb-hub), o app interno da igreja.

## O que o site faz

**Para quem vai visitar**
- **Próximo culto ao vivo** no topo, com "hoje", "amanhã" ou "acontecendo agora" no horário de Brasília, mesmo com o celular em outro fuso.
- **Planeje sua visita**: escolhe o culto e recebe o que precisa saber, com botão para salvar na agenda do celular.
- **Veja como é um culto**: os momentos do domingo em formato de stories, com fotos.
- **Como chegar**: Google Maps, Waze, Uber e "qual a distância de onde estou".
- **Agenda de eventos**, com contagem regressiva, link de inscrição, adicionar ao calendário (.ics) e compartilhar.

**Para quem já é da igreja**
- **Convide alguém**: gera um link pessoal ("o Kaique te convidou") para mandar no WhatsApp, ou uma imagem para os Stories. Quem abre vê um convite no topo do site.
- **"Eu vou!"**: a pessoa marca o culto e o site acompanha a visita (antes, no dia e depois, com um pedido de avaliação neutro).
- **Versículo do dia**, com sequência de dias e imagem para compartilhar.
- **Quiz dos ministérios**: descobre onde a pessoa pode servir.

**Por baixo**
- **PWA instalável**: funciona offline (service worker com estratégias por tipo de arquivo).
- **SEO local**: dados estruturados (`Church`, `Event`, FAQ), sitemap com imagens, Open Graph e nome, endereço e telefone idênticos ao perfil do Google.
- **Desempenho**: imagens WebP com miniaturas (`srcset`), ícones em subconjunto da fonte (~8 KB em vez de ~320 KB) e um modo leve para celulares mais simples.
- **Acessibilidade**: link para pular ao conteúdo, foco visível, regiões `aria-live`, respeito a `prefers-reduced-motion` e conteúdo que nunca fica escondido sem JavaScript.

## Eventos vindos do IEJB Hub

A agenda não é editada à mão. Quem cuida da comunicação publica o evento no Hub (*Eventos do site*), e um GitHub Action traz para cá:

```
IEJB Hub (Supabase) ──► eventos_do_site (RPC pública, só leitura)
                              │
         a cada 15 min        ▼
  .github/workflows/eventos-do-hub.yml ──► ferramentas/eventos-do-hub.py
                              │
                              ▼
     reescreve o bloco de eventos do index.html e faz commit
     só quando algo mudou (o GitHub Pages publica em seguida)
```

Todo campo é escapado antes de virar HTML. Se o Hub estiver fora do ar, o site continua com os últimos eventos.

## Estrutura

```
index.html                 página principal (seções + dados estruturados)
pages/                     galeria, privacidade e termos
404.html                   página de erro (caminhos absolutos)
avaliar/                   atalho para a avaliação no Google (QR impresso)
estilo/
  style.css                folha única: tokens → base → seções → movimento
  icones.css, fontes/      subconjunto do Font Awesome (gerado, não editar)
script/
  script.js                comum a todas as páginas
  visita.js                recursos de visita (só no index)
  versiculos.js            lista do versículo do dia
sw.js, manifest.webmanifest  PWA
ferramentas/               scripts Python de manutenção (não vão para o site)
```

## Rodando localmente

Não há instalação nem build: abra o `index.html` ou use um servidor estático.

```bash
git clone https://github.com/kaiquednzz/iejb-site.git
cd iejb-site
python3 -m http.server 5501   # e abra http://localhost:5501
```

No VS Code, a extensão **Live Server** já está configurada na porta 5501.

### Ferramentas

| Script | Quando usar |
|---|---|
| `python3 ferramentas/gerar-miniaturas.py` | Depois de adicionar fotos: gera as versões `-400` e `-800` em WebP |
| `python3 ferramentas/gerar-icones.py` | Depois de usar um ícone novo do Font Awesome (senão ele aparece em branco) |
| `ferramentas/eventos-do-hub.py` | Roda sozinho no GitHub Actions; não precisa chamar à mão |

Precisam de Pillow e fonttools (`pip install pillow fonttools brotli`).

## Projetos relacionados

- **[IEJB Hub](https://github.com/kaiquednzz/iejb-hub)**: o app interno da igreja (escalas e repertórios do louvor, financeiro, eventos), em [app.iejb.com.br](https://app.iejb.com.br).

## Licença

[MIT](LICENSE). Feito por [Kaique Diniz](https://github.com/kaiquednzz) para a IEJB.
