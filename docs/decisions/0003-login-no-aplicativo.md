# 0003. Login no aplicativo

Data: 2026-12-06
Status: aceita

## Decisões

1. **Chamadas ao servidor** direto da interface com `fetch`. O servidor responde às chamadas do app
   instalado (origem "null") e do modo de desenvolvimento via CORS. O login usa um token no
   cabeçalho `Authorization`, e não cookies.
2. **Token guardado criptografado**: o processo principal do Electron grava o token num arquivo,
   criptografado com `safeStorage` (a criptografia do Windows). A interface nunca lê o arquivo
   diretamente. Sem criptografia disponível, o login não é guardado.
3. **Endereço do servidor** definido na tela de login (padrão `http://localhost:4000`). A política
   de segurança do app (CSP) permite apenas `localhost:4000` e `*.ts.net:4000`, os nomes da rede
   privada Tailscale. Outro endereço exige ajustar a CSP.
4. **Servidor fora do ar** não apaga o login guardado. Só um 401 do servidor faz o app esquecer o token.
5. **Dados do chat de exemplo** passam a ser da pessoa logada (`identifyCurrentUser`) até o servidor
   fornecer servidores, canais e mensagens.

## Consequências

- Os testes da lógica usam armazenamento e servidor falsos, sem depender do Electron.
- Para os amigos acessarem de fora, falta o Tailscale e fazer o servidor escutar no endereço dele.