#!/usr/bin/env bash
# Instala o stack de design (Astryx, Hallmark, 21st MCP, Hairline, Unslop) no Claude Code,
# no escopo de usuário: vale para todos os seus projetos. Rode uma vez na sua máquina.
# Requisitos: Claude Code, Node 18+ (Astryx pede React 19 nos projetos que o usarem).
set -euo pipefail

echo "→ Marketplaces de plugins"
claude plugin marketplace add meta/astryx        # marketplace "astryx"
claude plugin marketplace add nutlope/hallmark   # marketplace "hallmark"
claude plugin marketplace add 21st-dev/magic-mcp # marketplace "21st-dev"
claude plugin marketplace add heydamir/unslop    # marketplace "heydamir"

echo "→ Plugins"
claude plugin install astryx@astryx      # skill /astryx (sistema de design da Meta)
claude plugin install hallmark@hallmark  # skill /hallmark:hallmark (50 temas + sloplint)
claude plugin install 21st@21st-dev      # MCP 21st (ex-Magic MCP) + 9 skills 21st-*
claude plugin install unslop@heydamir    # skill /unslop (auditoria + 9 passes)

echo "→ Hairline (skill, não é plugin)"
npx -y skills add lucasmarkes/hairline -g --agent claude-code -y   # /hairline-create e /hairline-adopt

echo "→ CLI do Astryx (global)"
npm i -g @astryxdesign/cli

echo "→ Opcionais: verificação em navegador (Hallmark sloplint --render, Hairline look.mjs, Unslop)"
npm i -g puppeteer-core || true
# Para o vídeo "story" do Unslop: instale também o ffmpeg (brew install ffmpeg / apt install ffmpeg)

cat <<'MSG'

Pronto. Falta só:
  1. Abra uma sessão nova do Claude Code (ou rode /reload-plugins).
  2. Rode /mcp e autentique o servidor "21st" (abre login OAuth no 21st.dev).
     Sem OAuth? Pegue uma chave em https://21st.dev/mcp e use o header x-api-key.
     Chaves antigas do Magic MCP foram resetadas: gere uma nova.
  3. Confira: claude plugin list   e   claude mcp list
MSG
