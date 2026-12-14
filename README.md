# Stack de design para Claude Code

Kit de instalação e uso de: **Astryx** (meta/astryx), **Hallmark** (nutlope/hallmark), **21st MCP** (21st-dev/magic-mcp),
**Hairline** (lucasmarkes/hairline) e **Unslop** (heydamir/unslop).

## Conteúdo
| Arquivo | Para quê |
| --- | --- |
| `setup.sh` | Instala tudo na sua máquina, no escopo de usuário (todos os projetos). Rode uma vez. |
| `project-template/CLAUDE.md` | As diretrizes: qual ferramenta usar em cada fase e as regras de cada uma. Copie para a raiz de cada projeto. |
| `project-template/.claude/settings.json` | Faz o projeto pedir os 4 plugins automaticamente para quem abrir (colegas, sessões na nuvem). |

## Instalação (uma vez)
```bash
bash setup.sh
```
Depois abra uma sessão nova do Claude Code, rode `/mcp` e autentique o servidor **21st** (login OAuth no 21st.dev).

## Em cada projeto novo
```bash
cp -r design-stack/project-template/. meu-projeto/
```
O Hairline não é plugin, então o `settings.json` não o instala. Para o projeto levar a skill junto, rode `npx skills add lucasmarkes/hairline` dentro dele (sem `-g`) e faça commit de `.claude/skills/`.
(Se o projeto usar Astryx, rode também `npx @astryxdesign/cli init` — ele adiciona o próprio bloco ao CLAUDE.md.)

## Fluxo
```
1. Base     Astryx (apps/dashboards)  ou  Hallmark (landing/sites)
2. Peças    21st MCP  → adaptar aos tokens da base
3. Vida     Hairline  → 1 figura por tela, cores do tema
4. Revisão  Unslop    → 9 passes  (+ sloplint do Hallmark em landings)
```

## Comandos
| Ferramenta | Comando |
| --- | --- |
| Astryx | `astryx build "<ideia>"`, `astryx template <nome> <caminho>`, `astryx component <Nome>`, `astryx search '<termo>'` |
| Hallmark | `/hallmark:hallmark <pedido>`, `... redesign <caminho>`, `... audit <caminho>` |
| 21st | Em linguagem natural: "busque no 21st um componente de pricing" (ferramentas `search`, `get_component`, `search_logo`, `generate`) |
| Hairline | `/hairline-create <ideia>`, `/hairline-adopt <arquivo.svg>`, ou `npm i @lucasmarkes/hairline` |
| Unslop | `/unslop esta dashboard`, `/unslop o hero de https://...` |

## O que mudou em relação à descrição original
- **Magic MCP agora é o "21st MCP".** O pacote `@21st-dev/magic` virou só um proxy de compatibilidade e **as chaves antigas foram resetadas**. Os comandos `/ui` e `/21` não existem mais: peça em linguagem natural. A geração por IA (`generate`) só aparece se sua conta tiver IA habilitada.
- **Hairline** é, antes de tudo, uma biblioteca de 33 figuras isométricas que reagem ao cursor; as 10 regras vêm com a skill `hairline-create`, que desenha figuras novas no mesmo motor.
- **Astryx** exige React 19 e está em beta.
- **Hallmark** via plugin é chamado como `/hallmark:hallmark` (via `npx skills add nutlope/hallmark -g` fica `/hallmark`). Use só um dos dois jeitos.
- **Unslop:** se você já tiver uma cópia em `~/.claude/skills/unslop`, apague, senão ela sobrepõe o plugin.

## Avisos
- Skills rodam com as mesmas permissões do Claude Code. Os 5 repositórios são públicos e de autores conhecidos, mas vale olhar antes de instalar.
- Unslop: licença CC BY 4.0 (exige crédito ao autor se você redistribuir a skill). Astryx, Hallmark e Hairline são MIT; o 21st MCP é ISC.
- 21st: o código de alguns componentes é pago; a IA hospedada consome créditos.
