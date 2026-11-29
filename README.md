# NÃO SE MEXA!

Jogo 3D de terror e sobrevivência, em primeira pessoa, para navegador — solo ou cooperativo com até 3 jogadores.
Vocês estão presos numa mansão vitoriana gerada proceduralmente. Encontrem as chaves, destranquem a saída
no hall de entrada e fujam antes que **a criatura** toque em alguém (o toque mata na hora).

- **Fase 1 — A criatura vê:** ela só percebe quem **se move** no campo de visão dela.
- **Fase 2 — A criatura escuta:** barulhos chamam a atenção dela (veja os níveis de som abaixo).
- **Fase 3 — A criatura fareja:** a cada 20–30 s ela para e fareja os rastros deixados pelos jogadores.

### Novidades da v1.1.0 (game jam Apex Horror 2026)
- **As 3 fases na mesma partida:** cada chave colocada na porta causa um **apagão para todos** e o cartão
  "FASE 2 — ELA OUVE" / "FASE 3 — ELA FAREJA"; a 3ª chave abre a porta.
- **Barra de detecção** (olho no alto da tela + barra sobre a cabeça dela): enche enquanto ela te vê se mexer (mais rápido
  perto, correndo ou com a lanterna nela), esvazia devagar; só cheia ela persegue. Seta indica quando ela está atrás.
- Visão dela mais curta (≈10,5–12 m, 80°); **lanterna muito mais forte** (ilumina o corredor inteiro, queda suave).
- Mais sons da criatura (respiração, rosnados, estalos), batimento cardíaco ligado à barra, música de pavor que cresce por fase.
- Objetivo na tela ("Encontre a chave 1/3"), cartão de controles (H), "Testar jogo" foi para Configurações,
  Créditos com **Arquivos oficiais do jogo** e **licenças de terceiros** (THIRD_PARTY_LICENSES.md, gerado no build).
- Versão web: botão **Baixar para PC (Windows)**; build para o **itch.io**: `npm run build:itch` → `dist-itch/nao-se-mexa-web.zip`
  (usa o servidor online `nao-se-mexa-krxo.onrender.com`, definido em `client/src/serverUrl.js`).

### Novidades da v2 (BETA)
- **3 chaves por casa**, dentro de uma gaveta/porta específica de um móvel ou **sobre mesas**; mudam de lugar a cada partida.
  Cada gaveta abre separadamente (mire com o pontinho). A chave achada **brilha branco, piscando de leve**.
- **Inventário:** o HUD mostra "Você tem N chave(s)". Com chave no bolso, a **porta de saída aparece através das paredes**.
  A porta precisa de **3 chaves colocadas**, por qualquer jogador e em parcelas (ex.: 2 + 1).
- **Níveis de som** com onda na tela: **vermelho** = a casa inteira ouve · **amarelo** = o andar todo e o de baixo ·
  **baixo** (branco) = o cômodo e os vizinhos. Agachado = silêncio total; andar em pé = só às vezes a madeira range (ouvido de
  perto); correr = sem rangido, mas passos ouvidos. Objetos: esbarrão leve balança, forte derruba (vidro/metal = mais alto).
- **Criatura:** só vê quem se mexe; visto de muito longe, ela vem andando aos poucos. Ao ouvir um som longe, corre; perto,
  desacelera, vai ao local, circula e confere os cômodos vizinhos. Nunca some por muito tempo (às vezes vai longe, às vezes
  aparece perto "do nada", sem teleporte). Jogador parado e despercebido não morre por ela passar raspando.
- **A história da casa:** bilhetes, páginas de diário, livros abertos e um recorte de jornal sobre os móveis, quadros da
  família e desenhos de criança colados nas janelas contam o que aconteceu com os Albuquerque (1961–1974). Mire e aperte
  **E** para ler ou olhar o quadro; **E** de novo (ou se afastar) fecha. **O jogo não pausa enquanto você lê.**
- Colegas mortos ficam **caídos no chão** (pose de corpo); música do menu e da partida mais sombria; passos da criatura
  com peso e garras na madeira.
- **Máximo de 3 jogadores.** Morte de um colega não é anunciada — só quem acha o corpo fica sabendo; se ele levava chave, o
  corpo aparece como "fantasminha" através das paredes e dá para pegar as chaves dele.

## Como rodar localmente

Requisitos: **Node.js 18 ou superior**.

```bash
npm install        # instala three, vite e ws
npm run build      # compila o cliente (Three.js + Vite) para /dist
npm start          # inicia o servidor HTTP + WebSocket (porta 3000 ou $PORT)
```

Abra `http://localhost:3000`. Para jogar com amigos na mesma rede, eles abrem `http://SEU-IP:3000`.
A aba de testes fica em `http://localhost:3000/testar`.

## Controles

| Tecla | Ação |
|---|---|
| W A S D | andar |
| Mouse | olhar (clique na tela para capturar o mouse) |
| Shift | correr (gasta fôlego e faz mais barulho) |
| Ctrl (segurar) / **C** (alternar) | agachar — use **C** se o navegador fechar a aba com Ctrl+W |
| Espaço | pular |
| E | interagir (ler bilhetes/livros, olhar quadros, portas, cada gaveta, armários, baús, caixas, prateleiras, chave, colocar chaves na saída, corpo com chaves, derrubar objetos) |
| F | liga/desliga a lanterna |
| Esc | pausa (o mundo **não** para — a criatura continua andando) |
| F3 | mostra/esconde FPS e resolução de render |

## A lanterna (regra exata)

- **Ligada:** você enxerga melhor, mas fica mais visível. O alcance em que a criatura percebe seu movimento é
  multiplicado por **1,2** (base 10,5–12 m conforme a fase; campo de visão de 80°) e o campo de visão dela ganha **+14°** para você.
- **Feixe na criatura:** se o feixe (cone de 22°, até 13 m, sem paredes no caminho) atinge a criatura **enquanto você
  se move**, ela te detecta imediatamente, mesmo fora do campo de visão dela.
  Se você estiver **parado**, ela **não** te detecta: apenas nota a luz e vai **investigar a região** (com erro de
  posição), como se fosse um som.
- **Desligada:** o alcance cai para **×0,75** — exceto se você estiver perto (≤ 3,5 m) de uma luminária acesa.
- **Jogador parado continua indetectável pela visão**, com ou sem lanterna. Girar a câmera não conta como movimento:
  o servidor mede o deslocamento do corpo, separado da rotação da câmera.

## Multiplayer

- **Criar sala** gera um código de 5 caracteres. Compartilhe o código ou o link `https://seu-jogo/?sala=CODIGO`.
- Na sala de espera: lista de jogadores, estado de pronto, botão **Copiar código**, **Compartilhar convite**, **Sair**.
  Só o anfitrião inicia, e só quando todos estiverem prontos.
- O **servidor é autoritativo**: gera a semente da mansão, valida movimentos (velocidade e paredes), portas,
  recipientes, chaves, saída, mortes e roda a IA da criatura. Os clientes geram a mesma mansão a partir da
  semente + versão do gerador e conferem o *hash* do mapa.
- Queda de conexão: o cliente tenta voltar à mesma sala por 30 s usando um *token* de reconexão (também ao
  recarregar a página). Se o anfitrião sair, outro jogador vira anfitrião automaticamente. Se o servidor cair,
  aparece a tela **SERVIDOR DESCONECTADO**.
- Jogadores mortos viram **espectadores** (clique ou Q para alternar quem observar). A partida termina em vitória
  se ao menos um jogador escapar e não restar ninguém vivo dentro da mansão.
- O modo **solo** usa exatamente o mesmo caminho pelo servidor (sala de 1 jogador).

## Aba TESTAR JOGO (`/testar`)

Usa a mesma implementação do jogo, com um painel de diagnóstico opcional: estado da criatura, sentidos ativos,
último som percebido, última região investigada, farejamento, chaves, saída, conexão e semente. Permite gerar e
validar mansões com qualquer semente (mapa dos 4 andares), jogar com uma semente específica, regenerar a mansão
durante a partida e criar salas multiplayer de teste.

## Configurações (salvas no navegador)

Qualidade gráfica (**Baixa**: sem sombras, sem bloom, sem AA, render até 1280×720, mapas de 256 px · **Média**: sombras
1024, bloom, FXAA, render até 1920×1080 · **Alta**: sombras 2048, bloom, SSAO, SMAA, render até 2560×1440 · **Ultra (4K)**:
como a Alta + render até 3840×2160, mapas de 1024 px e 10 luzes), volume geral/efeitos/ambiente, sensibilidade do mouse,
campo de visão e inverter eixo vertical.

**Imagem "estilo DLSS" (v4).** No navegador não existe DLSS de verdade; o jogo faz o equivalente honesto em WebGL:
- **Resolução dinâmica** (ligada por padrão): a cena 3D é desenhada numa imagem menor que a tela (entre 50–60% e 100%,
  conforme o preset) e a escala se ajusta a cada ~0,5 s para segurar o **FPS alvo** (30 / 60 / 120 / sem limite). Tem
  histerese: se uma subida não couber, espera cada vez mais antes de tentar de novo, para não ficar oscilando.
- **Upscale + nitidez estilo FSR 1:** a imagem é ampliada para a resolução da tela com filtro bicúbico (Catmull-Rom) com
  anti-halo, e recebe nitidez adaptativa ao contraste (fórmula do RCAS da AMD). O **FXAA/SMAA** roda antes, na resolução
  de render. HUD e menus continuam sempre na resolução nativa.
- **Resolução máxima:** 1080p / 1440p / 4K / nativa do monitor (limita o tamanho da imagem final;
  escolher Ultra com 1080p/1440p selecionado passa para 4K; nunca renderiza acima da tela). **Nitidez:** 0–100% (padrão 50%). **Escala de renderização:** fixa, só vale com a dinâmica desligada.
- **F3** (ou "Mostrar FPS e resolução" nas configurações) mostra FPS, ms por quadro, resolução de render → tela,
  draw calls e triângulos.

Estatísticas (partidas, vitórias, mortes, fases
concluídas, tempo sobrevivido) também ficam no `localStorage`.

## Testes

```bash
npm test     # node:test — fases 1–3, níveis de som, IA v2, chaves/gavetas/depósito, rede (3 jogadores, heartbeat, erros), 500 sementes, móveis
node test/simulate.mjs 4 1,2,3          # partidas simuladas com robôs (1 e 3 jogadores)
node test/simulate.mjs 3 1 frozen       # criatura congelada: confere chaves alcançáveis + saída
npm run e2e  # navegador real (puppeteer) com 2 páginas + capturas em shots/
node e2e/perf-probe.mjs antes   # v4: draw calls / triângulos por quadro em 4 pontos da casa (renderer.info)
node e2e/dynres-probe.mjs       # v4: controlador da resolução dinâmica (real + simulação de GPU com vsync)
ONLY=hall,wardrobe EXTRA='&res=0.67' node e2e/v3-shots.mjs shots/x   # capturas com render a 67% + upscale/nitidez
```

O teste E2E precisa do puppeteer (`npm i -D puppeteer`, não incluído nas dependências para não pesar no deploy).
Neste ambiente o Chrome foi instalado em `.puppeteer-cache`: use `PUPPETEER_CACHE_DIR=$PWD/.puppeteer-cache npm run e2e`.

## Publicar no Render

O arquivo `render.yaml` já está pronto (Web Service Node):

- **Build Command:** `npm install --include=dev && npm run build`
- **Start Command:** `npm start`
- O servidor escuta em `0.0.0.0:$PORT` (`process.env.PORT`) e responde `/health`; o cliente usa `wss://` quando a página é https.

Crie um *Blueprint* no Render apontando para o repositório, ou um Web Service com os comandos acima.
Observação: no plano gratuito o serviço “dorme” sem uso; a primeira conexão pode demorar alguns segundos.

## Versão para PC

O jogo também existe como **programa instalável** (Electron). O app traz o servidor do jogo embutido: o **Solo funciona 100% offline**, e o multiplayer pode usar este PC, o servidor online ou a rede local. A versão aparece no título da janela e no canto do menu (ex.: `PC · v1.1.0`), para diferenciar os instaladores.

### Instalar no Windows (10/11, 64 bits)
1. Baixe `NaoSeMexa-Setup-1.1.0.exe` e abra. O instalador tem o visual do jogo (mansão escura, olhos da criatura, textos em português) e não pede senha de administrador.
2. O instalador ainda **não tem assinatura digital** (certificado pago), então o Windows pode mostrar **"O Windows protegeu o computador"** (SmartScreen). Clique em **Mais informações** → **Executar assim mesmo**. O aviso diminui sozinho conforme mais gente baixa a mesma versão.
3. Siga as telas: boas-vindas → avisos → **"Onde você quer ficar preso?"** (pasta; o padrão é `%LOCALAPPDATA%\Programs\NaoSeMexa`) → instalação → **"Ele acordou. Boa sorte."** com a opção **Entrar na mansão agora**.
4. Ficam atalhos na **Área de Trabalho** e no **Menu Iniciar** ("NÃO SE MEXA!"). Para desinstalar: *Configurações → Aplicativos → NÃO SE MEXA!* (dá para apagar também o progresso salvo).
5. Para conferir se o arquivo é o original: `certutil -hashfile NaoSeMexa-Setup-1.1.0.exe SHA256` e compare com o `NaoSeMexa-Setup-1.1.0.exe.sha256` publicado junto.

### Linux (64 bits)
```bash
chmod +x NaoSeMexa-1.1.0.AppImage
./NaoSeMexa-1.1.0.AppImage
```
(Se não abrir em distribuições sem FUSE 2: `sudo apt install libfuse2`.)

### Mac
Há um `NaoSeMexa-1.1.0-mac-x64.zip` **experimental e sem assinatura** (Intel; em Macs M1/M2/M3 roda pelo Rosetta). Descompacte, arraste o app para *Aplicativos* e, se o macOS disser que está "danificado" ou de "desenvolvedor não identificado", rode no Terminal `xattr -cr "/Applications/NÃO SE MEXA!.app"` e abra com botão direito → **Abrir**. Uma versão para Mac sem esses avisos exige um Mac e uma conta de desenvolvedor da Apple.

### Teclas do app
- **F11** — tela cheia (liga/desliga) · **Ctrl+Shift+I** — ferramentas de diagnóstico.
- Sem barra de menu; Ctrl+W não fecha a janela (o agachar com Ctrl é seguro).

### Multiplayer no app
Na tela **Jogar/Multiplayer** aparece o quadro **SERVIDOR DO MULTIPLAYER** (só no app; o site continua igual):
- **Local (este PC)** — salas no servidor embutido (só quem está neste computador).
- **Online (nao-se-mexa-krxo.onrender.com)** — salas no servidor da internet; amigos entram pelo app ou pelo site (o convite copiado é um link do site). Se o servidor gratuito estiver dormindo, a primeira conexão leva até ~1 minuto.
- **Hospedar na rede local** — este PC vira o servidor para a mesma rede Wi-Fi/cabo. O quadro mostra o endereço, ex. **`192.168.0.10:7777`** (porta 7777; se estiver ocupada, outra livre). Crie a sala normalmente e passe o endereço + código. Na primeira vez, o Windows pergunta sobre o firewall: marque **Redes privadas** e clique **Permitir acesso**.
- **Entrar por IP** — digite o `IP:porta` do anfitrião, depois o código da sala em **Entrar em sala**.

O modo **Solo** sempre usa o servidor deste PC, mesmo com outra opção marcada.

### Gerar uma nova versão (instaladores)
Tudo do app fica em `desktop/` (o deploy do Render não muda: `render.yaml` e `npm start` continuam iguais).
```bash
npm install                 # na raiz (cliente/servidor)
cd desktop && npm install   # Electron + electron-builder (baixa o Electron)
npm run release -- 1.0.1    # grava a versão e gera os instaladores
```
Saída em `dist-desktop/` na raiz do repositório (ou na pasta de `NSM_OUT=/caminho`): `NaoSeMexa-Setup-1.0.1.exe`, `NaoSeMexa-1.0.1.AppImage` e um `.sha256` para cada. `--win` / `--linux` geram só um; `--mac` inclui o `.zip` do Mac. O nome do instalador é sempre `NaoSeMexa-Setup-<versão>.exe`.
- **Precisa de:** Node 22+, **NSIS ≥ 3.08** (Linux: `sudo apt-get install -y nsis` · Windows: `winget install NSIS.NSIS` · macOS: `brew install makensis`) e **Python 3 + Pillow** (`pip install pillow`) para desenhar a arte do instalador. Não precisa de wine: o mesmo comando funciona em Linux (x64/ARM), macOS e Windows.
- O instalador é um script NSIS próprio: `desktop/build/installer/installer.nsi` (páginas, textos e cores). A arte sai de `make-art.py` (artes do jogo + fontes Creepster, IM Fell, Special Elite e Cinzel em `build/installer/src/`) e o som final de `make-sound.py`; a pasta `art/` é gerada no build e não vai para o repositório.
- Testar o app sem instalar: `cd desktop && npm start`.
- Ícones: `desktop/build/make-icon.py` gera `icon.png`, `icon.ico` e `icons/`; o ícone do desinstalador sai do `make-art.py`.
- `node_modules/`, `dist/`, `desktop/game/` (cópia gerada do jogo), `desktop/build/installer/art/` e `dist-desktop/` não vão para o ZIP/repositório.

### Menos avisos de "arquivo suspeito" (e assinatura no futuro)
Sem certificado não dá para eliminar o SmartScreen, mas o build já faz o que reduz falsos positivos: saída padrão do NSIS/electron-builder (sem UPX, sem compactadores ou ofuscação), metadados completos no `.exe` do jogo e no instalador (Produto "NÃO SE MEXA!", Empresa "NÃO SE MEXA! Jogos", descrição, copyright, versão 1.1.0, appId `com.naosemexa.game`), instalação só no perfil do usuário (sem pedir administrador), nome de arquivo estável e `.sha256` publicado. Se um antivírus reclamar, envie o arquivo como falso positivo (Microsoft: https://www.microsoft.com/wdsi/filesubmission).

**Para assinar depois** (certificado OV/EV de code signing):
- Certificado `.pfx`: defina `CSC_LINK=/caminho/certificado.pfx` e `CSC_KEY_PASSWORD=senha` e rode `npm run release -- <versão>`. O electron-builder assina o `NaoSeMexa.exe`; o `scripts/sign.mjs` assina o instalador e o desinstalador (signtool no Windows, `osslsigncode` no Linux/macOS), com carimbo de tempo.
- **Azure Trusted Signing** (assinatura em nuvem, mais barata): no Windows, adicione em `desktop/package.json` → `build.win.azureSignOptions` (`publisherName`, `endpoint`, `certificateProfileName`, `codeSigningAccountName`) com as variáveis `AZURE_TENANT_ID`, `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET`, e assine o instalador com o mesmo perfil (`signtool` + Trusted Signing dlib).
- O nome da empresa no certificado deve bater com `build.win.signtoolOptions.publisherName` e com `PUBLISHER` no `installer.nsi`.

**Microsoft Store (MSIX/AppX):** o pacote `appx` do electron-builder precisa das ferramentas do Windows SDK (`makeappx.exe`), então **não é gerado no Linux**. Num Windows com o SDK: crie uma conta de desenvolvedor, reserve o nome, preencha `build.appx` (`identityName`, `publisher`, `publisherDisplayName` da Partner Center) e rode `npx electron-builder --win appx` em `desktop/`. A Loja assina o pacote, o que acaba com o SmartScreen para quem instalar por lá.

## Estrutura

```
shared/   gerador de mansão (semente + versão), colisão, linha de visão, som, navegação — usado por servidor e cliente
server/   HTTP + WebSocket, salas, partida autoritativa, sentidos e máquina de estados da criatura, grade de cheiro
client/   Three.js: renderização, materiais/texturas procedurais, mansão, móveis, criatura (SkinnedMesh), mão em
          primeira pessoa, colegas, áudio Web Audio procedural (HRTF + oclusão), interface
test/     testes node:test
e2e/      teste de navegador (puppeteer)
desktop/  versão para PC (Electron): main.js (sobe o servidor embutido e abre a janela), preload.cjs (window.desktop),
          scripts/ (stage, build-win, release, sign, checksum), build/ (ícones e instalador)
```

Todos os modelos, texturas e sons são gerados por código — nenhum arquivo externo é baixado.

## EVA ENGINE (em breve)

O servidor também publica a pasta `public-eva/` em **`/eva/`** (ex.: https://nao-se-mexa-krxo.onrender.com/eva/).
Por enquanto é só uma página "EVA ENGINE — em breve"; para publicar a engine, basta colocar o build estático dela nessa pasta.
