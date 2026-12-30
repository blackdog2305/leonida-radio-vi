# Leonida Radio VI — Web (Celular e PC)

Versão Web responsiva (PWA) das **23 rádios musicais do GTA 6** com todas as **846 músicas oficiais** pré-resolvidas via clientes InnerTube do repositório [Lelonio/Square](https://github.com/Lelonio/Square) (**somente as músicas**, sem talk shows e sem comerciais/DJs).

## Funcionalidades
- **23 estações musicais e 846 músicas oficiais** (100% resolvidas com IDs de fallback automáticos).
- **23 logos vetoriais SVG exclusivas** em carrossel interativo: deslize no celular, arraste com o mouse no PC ou use as setas do teclado.
- **Comportamento real de rádio ao vivo**: ao sintonizar qualquer estação, a música já entra em um momento aleatório/ao vivo (modo **Sessão Aleatória** ou **Relógio 24h**) e avança automaticamente ao acabar.
- **Chiado de sintonia FM** sintetizado localmente via Web Audio API.
- **YouTube Music (padrão)**: reprodução via YouTube IFrame Player API oficial — se você estiver logado no **YouTube Music Premium** no navegador, aproveita sua conta sem anúncios, além de botão de 1 toque para abrir qualquer faixa direto no app YouTube Music.
- **Spotify Connect (opcional)**: suporte completo a OAuth 2.0 PKCE (`S256`) em HTTPS.
- **Responsivo & PWA**: funciona perfeitamente no celular (tela cheia com gavetas) e no PC (layout de estúdio em 2 colunas + atalhos de teclado: `←` `→`, `Espaço`, `R`, `N`, `M`).

## Créditos
- Catálogo base extraído do canal [@gta6-radiostation](https://www.youtube.com/@gta6-radiostation).
- Configuração dos clientes InnerTube (`WEB` / `WEB_REMIX`) baseada em [Lelonio/Square](https://github.com/Lelonio/Square).
