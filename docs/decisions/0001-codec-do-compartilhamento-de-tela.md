# 0001. Codec do compartilhamento de tela

Data: 2026-11-28
Status: aceita

## Contexto

O diferencial do Grifus é compartilhar a tela em 1080p e 60 fps, de graça. O app usa Electron
(Chromium) e LiveKit. Era preciso descobrir qual codec e qual forma de captura entregam a melhor
qualidade com o hardware disponível.

## Medições

PC de teste: Intel Xeon E5-2670 v3, AMD Radeon RX 580 2048SP, monitor de 75 Hz.
Todas com 1080p e conteúdo em movimento (TestUFO).

| Captura      | Codec           | Capturados/s             | Enviados/s | Codificador               |
| ------------ | --------------- | ------------------------ | ---------- | ------------------------- |
| Janela       | H.264           | 19                       | 19         | OpenH264 (software)       |
| Tela inteira | H.264 a 30 fps  | 30                       | 29         | OpenH264 (software)       |
| Tela inteira | H.264 a 60 fps  | 53                       | 49         | OpenH264 (software)       |
| Tela inteira | VP8 / VP9 / AV1 | 32 a 38 (janela pequena) | 32 a 38    | libvpx, libaom (software) |
| Tela inteira | H.265 a 60 fps  | 57                       | 58         | AMD H.265 (hardware)      |

`navigator.mediaCapabilities.encodingInfo` para WebRTC em 1080p:

- H.264 a 60 fps: software, não fluido.
- H.264 a 30 fps: software, fluido.
- H.265 a 60 fps: hardware, fluido.

## Decisão

1. Captura de tela inteira é o caminho padrão. A captura de janela do Electron ficou em cerca de
   19 fps (relato semelhante: electron/electron#41524).
2. H.265 por hardware é o codec padrão quando quem transmite e quem assiste têm suporte.
3. H.264 por software é o plano B quando alguém da chamada não tem HEVC por hardware.
4. VP8, VP9 e AV1 não serão usados por enquanto.

## Consequências

- O app precisa detectar o suporte de cada pessoa (`mediaCapabilities`) e compartilhar isso na sala.
- Se alguém sem suporte entrar durante uma transmissão em H.265, o app oferece reiniciar em H.264.
- Compartilhar janela continua disponível, com aviso de fps menor. Melhorar isso exige captura
  nativa do Windows (trabalho futuro).
- Quem assiste com internet fraca vai precisar de uma qualidade menor da mesma transmissão.
- Medido em um único computador. O H.265 por hardware depende da placa de vídeo e do driver de
  cada pessoa.
