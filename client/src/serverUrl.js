// v1.1: ÚNICO lugar com o endereço do servidor online (Render). Trocar aqui se o servidor mudar.
export const ONLINE_SITE = 'https://nao-se-mexa-krxo.onrender.com';
export const ONLINE_WS = 'wss://nao-se-mexa-krxo.onrender.com';
// Página servida FORA do servidor do jogo (build itch.io = VITE_STANDALONE=1, itch.zone/itch.io, arquivo local)?
// Então solo e multiplayer usam o servidor online.
export const STANDALONE = import.meta.env.VITE_STANDALONE === '1'
  || /(^|\.)itch\.(zone|io)$/i.test(location.hostname) || location.protocol === 'file:';
// Instalador do Windows (último release do GitHub, asset com nome fixo)
export const DOWNLOAD_WIN = 'https://github.com/Bandock-fagundes/nao-se-mexa/releases/latest/download/NaoSeMexa-Setup.exe';
