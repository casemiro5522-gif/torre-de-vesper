# Diretrizes de design de front-end

Este projeto usa um stack de design para não ter cara de "vibe coding". Cada ferramenta tem um papel.
Não misture os papéis: um sistema define a base visual, os outros trabalham dentro dela.

## 1. Escolha a base (uma só por projeto)

| Tipo de tela | Base | Como começar |
| --- | --- | --- |
| App, dashboard, painel interno, CRUD, formulários (React 19) | **Astryx** | `astryx build "<para que serve a página>"` → `astryx template <nome> <caminho>` |
| Landing page, site institucional, página de produto, portfólio | **Hallmark** | `/hallmark:hallmark <pedido>` (ele oferece 3 temas dos 50; diga `custom` para sem tema) |

Registre a decisão em `design.md` na raiz (base, tema, fontes, cor de destaque) e não a troque no meio do projeto.

### Regras do Astryx
- Toda página parte de um template; mantenha frame, gap e padding do template e troque só o conteúdo.
- Leia `astryx component <Nome>` antes de usar um componente. Texto de botão/badge/tab vai em `label`; booleanos começam com `is`/`has`; inputs usam `value` e `onChange`.
- Antes de entregar: nenhum `<div>`/`<span>` cru onde há componente, nenhum `.css`/`@apply` importado, nenhum `#hex` ou `px` fixo — use componente ou token.
- Tema: um dos sete (`neutral`, `butter`, `chocolate`, `matcha`, `stone`, `gothic`, `y2k`) ou overrides de CSS custom properties. Não envolva componentes para mudar o visual.

### Regras do Hallmark
- A página é construída pelo trabalho que ela faz: a ação principal fica onde a categoria espera e a página termina nela.
- Nunca invente fatos, números, depoimentos ou logos de clientes. Peça o material real.
- Rode `sloplint --render` antes de entregar. Os portões "Floor" (contraste, foco, reduced motion, layout de celular) nunca são ignorados.
- Em página existente: `/hallmark:hallmark redesign <caminho>` (mantém conteúdo e ligações) ou `audit <caminho>` (só relatório).

## 2. Componentes que faltam: 21st MCP

Use quando a base não tem a peça (ex.: um carrossel de logos, um seletor de datas especial, um bloco de preços).
1. `search` no 21st e `get_component` para o código.
2. **Adapte** ao sistema escolhido antes de colar: troque cores, raios, fontes e espaçamentos pelos tokens do Astryx ou pelas variáveis do tema Hallmark.
3. Não cole componente com gradiente roxo, glow ou sombra colorida — isso é exatamente o que o Unslop vai apontar depois.
4. `generate` (IA hospedada) só existe se a conta tiver IA habilitada; sem ela, use `search` + `get_component`.

## 3. Movimento e ilustração: Hairline

Para hero, estado vazio, seção "como funciona" ou página 404 — no máximo uma figura por tela.
- Pronta: `npm i @lucasmarkes/hairline` e `import { Terrain } from "@lucasmarkes/hairline/react"` (33 figuras).
- Nova: `/hairline-create <ideia>`; a partir de um SVG: `/hairline-adopt <arquivo.svg>`.
- Amarre as cores ao tema: `--hairline-plate` = cor de fundo exata da seção; `--hairline-hi` = a cor de destaque; `--hairline-edge/mid/lo` = tons de texto/borda do tema.

As 10 regras (uma figura que quebra uma não está pronta):
1. **Hit** — a área de hover não se move: teste o ponteiro contra a pose de repouso/alvo, nunca a pose na tela.
2. **Ordem** — atraso escalonado pela distância ao ponteiro (`|i − a| × 30–60ms`), não pela ordem da lista.
3. **Alcance** — limite (clamp) todo deslocamento; no máximo de intensidade a figura continua composta e dentro do quadro.
4. **Destaque** — o traço é o único destaque: sem preenchimento, glow, sombra ou gradiente; só um lugar brilhante por vez.
5. **Repouso** — o repouso é desenhado, nunca plano: é a miniatura e precisa funcionar sozinho.
6. **Honestidade** — placas opacas, guias tracejadas atrás da placa a que pertencem; nada aparece através de um sólido.
7. **Custo** — loops dormem fora da tela; nada de timer/rAF/animação CSS próprios.
8. **Dois relógios** — escolha discreta: ease-out de 700ms `(.32,.72,0,1)`; posição contínua: mola `k100 c18 m1`. Nada linear.
9. **Raio** — arredonde todo canto e desenhe menos: silhueta + um vinco interno, sem arestas verticais.
10. **Silêncio** — nada de texto dentro da figura; a geometria carrega a identidade, nomes vão para o read-out.

Respeite `prefers-reduced-motion` em qualquer outra animação do projeto também.

## 4. Antes de entregar: Unslop

Rode `/unslop <tela ou rota>` em cada tela principal ao final (ou quando uma tela "parecer de IA").
Ele audita primeiro e propõe uma direção antes de editar — leia e ajuste a direção antes de aprovar.
Os 9 passes, nessa ordem: **espaçamento → cor → ícones → texto → tipografia → layout → detalhes → visuais → movimento**.
- Em telas Astryx, as correções devem continuar usando componentes e tokens (não reintroduza CSS solto).
- Em páginas Hallmark, rode o `sloplint` de novo depois do Unslop.
- Se o Unslop disser que a tela já está boa, aceite os refinamentos pequenos e não force redesign.

## Sinais de "cara de IA" que nunca entram
Gradiente roxo/azul de fundo, glow e sombras coloridas, emoji como ícone de seção, eyebrow (rótulo em CAIXA ALTA espaçada) acima de todo título, uma palavra colorida no título, cards todos iguais em grade 3×, texto genérico ("Unlock the power of…", "Seamless", "Revolutionize"), números e depoimentos inventados, newsletter no fim de toda página, espaçamentos irregulares.
