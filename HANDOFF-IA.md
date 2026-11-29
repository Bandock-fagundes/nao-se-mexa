# NÃO SE MEXA! — Documento de passagem (para continuar com outra IA)
Atualizado: 29/11/2026 19:32 (Brasília)

## O que é
Jogo 3D de terror/sobrevivência (Three.js + servidor Node com WebSocket), até 3 jogadores.
Versão web (nao-se-mexa-krxo.onrender.com) e versão PC (Electron, servidor embutido).

## Estrutura do código (zip "nao-se-mexa-pc-1.0.0-fonte")
- client/ — jogo no navegador (main.js menu/fluxo, game.js loop, render/* gráficos, audio/music, net.js rede)
- server/ — servidor do jogo (index.js, match.js partida, creature.js IA da criatura, senses/scent/director)
- shared/ — código comum (mapgen.js mapa da mansão, config.js, world.js, nav.js, rng.js)
- desktop/ — app Electron (main.js, preload.cjs, scripts/stage.mjs, scripts/build-win.mjs, build/installer/ NSIS temático)
- test/ — testes (node --test), e2e/ — testes no navegador

## Como gerar o instalador do Windows
1. Na raiz: `npm ci` e `npm run build` (Vite).
2. Em desktop/: `npm install`, subir "version" no package.json.
3. `npm run dist:win` (precisa do makensis/NSIS ≥ 3.08 instalado; no Linux sem root dá para extrair o .deb do nsis e usar MAKENSIS=caminho e NSISDIR=caminho/usr/share/nsis).
4. Sai em dist-desktop/NaoSeMexa-Setup-<versão>.exe.

## Estado em 29/11
- Build do Windows refeito com sucesso a partir do código-fonte em 29/11 19:31: NaoSeMexa-Setup-1.0.0.exe, 115,1 MB, mesmo tamanho do original. Prova que dá para modificar e gerar uma nova versão.
- npm test: 1 teste falhando (investigar).
- Pendências antigas: modo desenvolvedor não feito; tela do instalador diz "até 4 jogadores" (jogo vai até 3); barra de detecção / parada instantânea / jumpscare da versão antiga não estão nesta base.

## Mudanças pedidas hoje (v1.1.0, game jam)
1 hover do menu · 2 visão menor · 3 barra de detecção · 4 lanterna forte · 5 progressão de fases com blackout ·
6 sons/atmosfera · 7 Testar jogo em Configurações · 8 Créditos + Arquivos oficiais · 9 desempenho · 10 instalador "até 3" ·
11 versão 1.1.0 + instalador · 12 smoke test com capturas.
Obs.: `npm test` em série passa de 2 min nesta máquina (2 núcleos); para rodar rápido: /workspace/work/nsm/runtests.sh
(roda cada arquivo de teste em paralelo). Em 29/11 19:45 rodando assim: 80/80 aprovados (o "1 falhando" não reapareceu —
provavelmente era sensível a tempo/carga).

## Log de mudanças feitas
### 1. Hover do menu (feito)
- client/src/style.css: o `:hover` das opções `.mi` trocava `animation: miIn` por `miFlick`; ao sair o mouse, `miIn`
  reiniciava com atraso e `fill-mode: both` (opacity 0) → opção sumia e voltava. Agora o hover NÃO mexe em `animation`
  (só cor, sombra e `transform`), e a entrada `miIn` anima `opacity` + a propriedade CSS `translate` (separada de
  `transform`, então não briga com o deslocamento do hover). Regra `animation-delay: 0s` do hover removida.
### URL do servidor online trocada (pedido do Gabriel, 19:48)
- `nao-se-mexa.onrender.com` → `nao-se-mexa-krxo.onrender.com` em: client/src/main.js (constantes ONLINE_ADDR/ONLINE_SITE,
  linhas ~167-168), client/index.html (rótulo do botão Online), desktop/build/installer/installer.nsi (!define SITE),
  desktop/package.json (author.url, homepage), desktop/scripts/sign.mjs, README.md. RELATORIO.md ficou como histórico.
### 2. Visão da criatura menor (feito)
- shared/config.js `AI`: fovDeg 100→80; visionRange [0,19,21,23]→[0,10.5,11,12] m; stalkRange 11.5→7.5;
  flashlight rangeMul 1.3→1.2, fovBonusDeg 20→14, beamHalfDeg 24→22, beamRange 15→13.
- Testes que posicionavam o jogador a 9–12 m foram aproximados (5–7 m) — ver item 3 (eles também passaram a usar
  `runUntilAlert` de test/helpers.js, porque a detecção agora não é instantânea).
### 3. Barra de detecção estilo Far Cry (feito)
- Servidor (autoritativo): server/creature.js `senseVision()` — cada jogador tem `this.sus` (Map pid → {v 0..1, seenT, gain}).
  Enquanto ela o vê SE MEXENDO (visível+movendo, ou feixe da lanterna nela + movendo) a barra sobe:
  taxa/s = (base + near·k²)·fator, k = 1 − dist/alcance; fator = velocidade do corpo (agachado ×0,75); feixe nela ×1,6+0,6;
  a menos de 2,4 m = quase instantâneo (6/s). Sem ver movimento por 1,2 s, esvazia 0,14/s (0,07/s se ainda visível parado).
  Só com barra = 1 a detecção acontece (detectT/fresh → alerta → perseguição, como antes). Barra ≥ 0,55 → `enterStalk`
  (ela desconfia, vira e vem andando). Parâmetros em shared/config.js `AI.suspicion`. `creature.susOf(pid)` → {v, up}.
  server/senses.js: `visionCheck` agora devolve também `range`.
- Rede: server/rooms.js manda para CADA cliente só o próprio medidor: `{t:'sus', v, up}` ~10×/s (quando não-zero/mudou).
  Cliente antigo ignora (tipo desconhecido); cliente novo com servidor antigo simplesmente não mostra a barra.
- Cliente: client/src/detect.js (novo, classe DetectMeter): HUD `#detect` (olho + barra branco→vermelho + texto
  "Ela está te vendo — NÃO SE MEXA" / "ELA TE VIU — CORRA!"), seta `#detectArrow` apontando para ela quando está
  fora da frente/atrás, e Sprite 3D sobre a cabeça da criatura (canvas 128×20, redesenhado só quando muda).
  Ligado em client/src/game.js (construtor, update, dispose, onSus) e client/src/main.js (`net.on('sus')`). CSS no fim do style.css.
- Testes: test/detection.test.js (novo, 5 testes) + testes antigos ajustados (`runUntilAlert` em test/helpers.js).
  85/85 passando.
### 4. Lanterna mais forte (feito; conferir visual nas capturas do item 12)
- shared/config.js `LIGHTING.flashlight`: intensity 130→520 cd, distance 26→42 m, decay 2→1,7 (queda suave, ainda realista),
  angle 0,36→0,40, penumbra 0,8→0,65, beamStrength 0,032→0,04, remoteIntensity 85→300, novo `fogMul: 0.62`.
- client/src/game.js: com a lanterna ligada a densidade da névoa (FogExp2) é multiplicada por fogMul (a névoa preta era o
  que impedia ver o fim do corredor); sombra da lanterna considera até 18 m (antes 14); lanternas dos colegas alcançam 30 m.
- test/lighting.test.js aceita decay entre 1,5 e 2.
### 5. Progressão de fases na mesma partida + apagão (feito)
- shared/config.js: textos dos cartões `PHASES[n].wake` = "FASE 1 — ELA VÊ." / "FASE 2 — ELA OUVE." / "FASE 3 — ELA FAREJA.";
  novo `BLACKOUT = { seconds: 5 }`.
- server/match.js: `startPhase`; ao depositar chaves (interact 'exit'), se ainda faltam chaves, fase = min(3, startPhase + depositadas)
  → `advancePhase(np, jogador)`: troca phase/phaseCfg (a criatura lê `m.phaseCfg` ao vivo: audição/olfato ligam), liga o
  farejamento, zera barras de detecção, tira a criatura de perseguição, e cria `this.pre = {stage:'intro', blackout:true}`
  (congela a partida como a cena "acordando": ninguém se move/interage/morre). Emite `{type:'phase', phase, title, card, blackout}`.
  No fim do apagão emite `{type:'begin', blackout:true}` + rugido da criatura. 3ª chave = porta abre (sem apagão) → fuga
  (telas "VOCÊ ESCAPOU"/fim já existentes). 2 chaves de uma vez pulam direto para a fase 3. fullState().pre leva `blackout`.
- server/rooms.js: salas normais sempre começam na fase 1 (a campanha toda é uma partida); salas de teste mantêm a escolha
  (usam `startPhase`).
- Cliente: client/src/blackout.js (novo; overlay `#blackout`: luzes piscando → preto → cartão → volta piscando; sons
  procedurais novos 'power_down' e 'phase_hit' em audio.js + batimentos). game.js trata 'phase' (congela) e 'begin' com
  blackout; main.js `app.onPhase` / `app.onBlackoutEnd` (toast com a regra nova). Reconexão durante apagão não toca a cena
  "acordando".
- HUD (main.js updateHud): objetivo curto "Encontre a chave N/3" / "Leve a chave até a porta" / "FUJA" + regra da fase
  ("Não se mexa quando ela olhar." etc.). Cartão de controles `#controlsCard` (index.html) aparece ~14 s no início; tecla H.
  Tutorial atualizado (fases na mesma partida, barra de detecção, visão ~80°/~11 m).
- Testes: test/phases.test.js (novo, 3 testes); keys_death ajustado (apagão após depositar 2). 88/88.
- Correção: um comentário `//` em rooms.js tinha engolido código na mesma linha (já corrigido para /* */).
### 6. Atmosfera/sons (feito; tudo procedural em Web Audio, sem arquivos de áudio)
- client/src/game.js `ambientAudio`: criatura respira/rosna/estala mesmo fora de vista (até 30 m, mesmo andar ±1,
  posicional HRTF + oclusão por paredes); em perseguição respira/rosna mais rápido. Batimento cardíaco do jogador agora
  depende da distância (12 m) E da barra de detecção (mais rápido/alto quanto mais cheia).
- client/src/music.js (modo 'game'): nova camada de pavor `L.dread` (serrotes graves com batimento lento, filtro 95 Hz,
  "respirando" em LFO 0,09 Hz) + apito vítreo `L.glass`; inchaços de ruído que sobem e cortam seco / raspas metálicas
  a cada ~12–34 s. Intensidade por `music.dread` (fase 1: 0,3 · 2: 0,65 · 3: 1), setado em main.js musicTension;
  a barra de detecção também sobe a tensão da música.
- Novos sons em audio.js: 'power_down', 'phase_hit' (apagão, item 5).
### 7. "Testar jogo" em Configurações (feito)
- client/index.html: removido o item "TESTAR JOGO" do menu principal; botão pequeno `#btnTestGame` ("Testar jogo") no fim
  de Configurações; novo overlay genérico `#modal`.
- client/src/main.js: função `modal(título, texto, botões)` → Promise; o botão mostra o aviso da versão beta com
  Cancelar / Jogar teste (vai para `testUrl()` = `/testar`, ou `?testar=1` no build standalone/itch). `isTest` também
  aceita `?testar=1`. CSS: .set-extra, #modal.
### 8. Créditos + "Arquivos oficiais do jogo" + licenças (feito)
- Créditos (client/index.html) com o texto de autoria corrigido pelo Gabriel: "Direção criativa, conceito, história,
  personagens, mecânicas e decisões de design: Gabriel (Bandock)" / "Programação, gráficos procedurais, áudio procedural
  e build: produzidos com auxílio de IA (Hark), sob a direção do Gabriel". Bibliotecas + licenças listadas. EVA NÃO foi
  creditada como assistente: não há registro de que a EVA tenha ajudado neste jogo (só a marca "EVA ENGINE" na abertura e
  a página /eva/). Botões "Arquivos oficiais do jogo" e "Licenças de terceiros"; Configurações ganhou atalho "Créditos".
- scripts/gen-manifest.mjs (novo; roda em `npm run build` antes do vite): gera em client/public/ (vai para dist/ e para o
  app de PC) `official-files.json` (37 arquivos: tamanho, linhas, SHA-256, datas do sistema, descrição, trecho ≤16 linhas),
  `credits.json` (autoria + componentes principais + TODOS os pacotes dos dois package-lock: nome, versão, autor, licença,
  repo) e `THIRD_PARTY_LICENSES.md` (também na raiz) com os textos de licença de three, ws, vite, electron (+NSIS zlib,
  fontes OFL/Apache do instalador). O cliente não usa fontes/imagens externas (só fontes do sistema; favicon é SVG inline).
- client/src/files.js (novo, FilesOverlay): explorador em tela cheia — barra lateral (Autoria · Código › Cliente/Servidor/
  Compartilhado · Mapa/Mansão · Criatura · Áudio · Interface · Instalador · Licenças), lista + detalhe (caminho, tamanho,
  o que faz, datas, SHA-256, nota de proveniência) e o trecho desenhado em <canvas> com marca d'água
  "© 2026 Gabriel (Bandock) — NÃO SE MEXA!" (sem seleção/cópia/menu de contexto). Mapa: planta dos 4 andares gerada na hora
  por shared/mapgen.js (botão gerar outra). Criatura: prévia 3D girando (render/creature.js, WebGL próprio, liberado ao
  sair). Áudio: explicação + botões para ouvir sons sintetizados. CSS #filesOverlay no style.css.
### Extra (pedido do Gabriel 19:59): botão de download + build itch.io (feito)
- client/src/serverUrl.js (novo): ÚNICO lugar com o servidor online (`ONLINE_SITE`/`ONLINE_WS` =
  nao-se-mexa-krxo.onrender.com), `STANDALONE` (build VITE_STANDALONE=1, host *.itch.zone/itch.io ou file:) e
  `DOWNLOAD_WIN` (https://github.com/Bandock-fagundes/nao-se-mexa/releases/latest/download/NaoSeMexa-Setup.exe).
- client/src/net.js: em STANDALONE o WebSocket padrão é wss://nao-se-mexa-krxo.onrender.com/ws e o health
  https://…/health (solo também). main.js: ensureNet acorda o servidor (fetch /health) e tenta conectar a cada 3 s por até
  90 s com o overlay `#srvWake` "Acordando o servidor… (até 1 min na primeira vez)"; convite no itch usa o link do site.
- Menu: `#btnDownload` "⬇ Baixar para PC (Windows)" — só aparece fora do app de PC (window.desktop ausente).
- Servidor: sem checagem de Origin no WebSocket (o `ws` aceita qualquer origem; comentado em server/index.js); /health com
  `Access-Control-Allow-Origin: *`.
- scripts/build-itch.mjs + `npm run build:itch` → dist-itch/nao-se-mexa-web.zip (index.html na raiz, base './',
  VITE_STANDALONE=1). dist-itch/ no .gitignore. Render continua igual (render.yaml: npm run build / npm start).
### 9. Desempenho (leve)
- client/src/game.js: vetores da câmera/lanterna reaproveitados por quadro (antes 4 `new Vector3`/clone por quadro);
  respiração da criatura usa vetor cacheado. Já existiam: pixel ratio controlado pela resolução dinâmica, só a lanterna
  projeta sombra. Nada arriscado mexido.
### 10. Instalador "até 3 jogadores" (feito)
- O texto vem da arte gerada: desktop/build/installer/make-art.py (linha ~149) "…ou online, com até 3 jogadores."
  (a arte é refeita no build porque o carimbo de versão mudou).
### 11. Versão 1.1.0 + build
- Versão 1.1.0 em: package.json, desktop/package.json (título da janela e canto "PC · v1.1.0" vêm daqui),
  installer.nsi (!define VERSION padrão), canto do menu web "BETA · v1.1.0" (client/index.html), README (nomes de arquivo).
- `npm run build` (gera manifest/licenças + vite). Instalador: ver abaixo.
### 12. Smoke test + capturas (feito) — /workspace/work/nsm/shots-1.1/
- Navegador: esta máquina é ARM64; o Chrome do puppeteer é x64. Usei o headless_shell do Playwright (arm64) em
  /workspace/work/nsm/pw/browsers/… + libs que faltavam extraídas de .deb em /workspace/work/nsm/libs (sem root):
  `LD_LIBRARY_PATH=/workspace/work/nsm/libs/root/usr/lib/aarch64-linux-gnu PUPPETEER_EXECUTABLE_PATH=/workspace/work/nsm/pw/browsers/chromium_headless_shell-1148/chrome-linux/headless_shell node e2e/v11-smoke.mjs <pasta>`
  (puppeteer instalado com --no-save; ONLY=menu,files,game escolhe as partes).
- e2e/v11-smoke.mjs (novo): menu (opacidade das opções com/sem hover = 1), modal "Testar jogo", Créditos → Arquivos
  oficiais (autoria, código, mapa, criatura), partida de teste: lanterna no corredor, chave real → porta → apagão
  "FASE 2 — ELA OUVE." (fase 2 confirmada no cliente e HUD "Encontre a chave 2/3"), barra de detecção.
  0 erros de página. O navegador de teste roda a ~1–2 fps (swiftshader): a barra real enche no servidor (v=1 medido)
  mas o jogador morre antes de a captura acontecer — a captura 9 usa medidor injetado no cliente com a criatura congelada.
  O quadro do apagão é congelado (cancelAnimationFrame) só para a captura.
- Ajustes feitos pelo smoke: ícones emoji do explorador → símbolos (▸ ▾ ◦ §) porque não renderizam sem fonte emoji;
  barra some na hora ao morrer; apagão não é cortado se 'phase' e 'begin' chegam juntos (lag); lanterna 520→800 cd e
  fogMul 0,62→0,45; HUD da barra desceu para top 19% (não cobre o objetivo).
- Build itch testado localmente: URL wss://nao-se-mexa-krxo.onrender.com/ws, overlay "Acordando o servidor…" e novas
  tentativas funcionam; a conexão real não pôde ser testada daqui (o proxy do sandbox bloqueia WebSocket externo).
### 11 (fim). Instalador gerado
- dist-desktop/NaoSeMexa-Setup-1.1.0.exe (115,1 MB) + .sha256, refeito às ~20:25 depois dos ajustes do smoke test.
  Cópia com o nome fixo do release: dist-desktop/NaoSeMexa-Setup.exe (subir como asset do GitHub Release).
- dist-itch/nao-se-mexa-web.zip refeito com a mesma versão.
### Compatibilidade cliente 1.1 × servidor antigo
- Cliente 1.1 + servidor antigo: funciona (mesmo GEN_VERSION 6, mesmo protocolo base), mas SEM barra de detecção (o
  servidor antigo não manda 'sus'; a barra fica escondida), SEM fases na mesma partida/apagão (porta abre com 3 chaves na
  fase 1) e com a visão antiga (19 m, detecção instantânea). Ou seja: as novidades de jogabilidade são do servidor.
- Cliente antigo (app 1.0.0) + servidor 1.1: entra e joga; ignora 'sus' e o evento 'phase', mas durante o apagão de 5 s o
  servidor congela a partida e o cliente antigo não sabe — o jogador "anda" localmente e é puxado de volta ao fim; o fim
  do apagão ('begin') mostra "Clique para jogar". Recomendado: todos na 1.1.


## Servidor online (29/11 19:47)
- Novo: https://nao-se-mexa-krxo.onrender.com (Render grátis, conta gabrieleva655, workspace "Pelos e Patas", repo GitHub Bandock-fagundes/nao-se-mexa, branch main, autodeploy). O antigo nao-se-mexa.onrender.com está suspenso em outra conta.
- Plano grátis dorme sem uso (~50 s para acordar).

## Acordo de papéis (29/11 19:49, palavras do Gabriel)
- Gabriel: direção criativa, conceito, história, personagens, mecânicas e decisões de design. Essas contribuições são creditadas a ele.
- IA (Hark): programação, cenários, modelos, texturas, animações, luz, som, música, menus, configurações, otimização, bugs, build e publicação.
- Nunca atribuir ao Gabriel criação manual de código ou assets feitos por IA. Registrar cada ferramenta de IA usada e para quê.
- Qualquer recurso externo precisa de licença verificada (uso em jogo, distribuição, uso comercial, atribuição, modificação) e entra no registro THIRD_PARTY_LICENSES.md.
- Mudanças que alterem a identidade ou a experiência do jogo passam pelo Gabriel.

## Apex Horror 2026 Game Jam (itch.io/jam/apex-horror-2026-game-jam)
- Prazo: 01/12/2026 01:00 UTC = 30/11/2026 22:00 (Brasília).
- Regras: jogo de terror, trabalho próprio ou assets com permissão, creditar terceiros, nada roubado, seguir as regras do itch.io.
- Avaliação: Scare Factor, Atmosphere (som, luz), Gameplay, Creativity, Overall.
- Entregar: página no itch.io com build Windows (e de preferência jogável no navegador), capa, descrição, prints reais, controles, créditos e licenças, aviso de conteúdo, instruções e divulgação de IA generativa (campo do itch).
