# 0002. Backend e autenticação

Data: 2026-12-05
Status: aceita

## Contexto

O Grifus precisa de contas de usuário e dados persistentes. O app é um projeto de portfólio usado
por amigos, sem orçamento para hospedagem nem e-mail, e com foco em privacidade.

## Decisões

1. **Estrutura**: o app desktop continua na raiz. O servidor fica em `server/` e o código
   compartilhado em `shared/`, como workspaces do npm. Mover o app para `apps/desktop` aumentaria o
   risco com o empacotamento do Electron sem benefício extra.
2. **Banco**: PostgreSQL instalado no Windows em desenvolvimento. O Docker Desktop no Windows 10 só
   suporta a versão 22H2, então fica para a fase de hospedagem.
3. **Acesso a dados**: SQL puro com o pacote `pg` e migrações em arquivos `.sql`, sem ORM por enquanto.
4. **Sessões**: token aleatório de 32 bytes; o banco guarda só o hash SHA-256. Mais simples de
   revogar que JWT.
5. **Senhas**: scrypt do Node (N=2^15, r=8, p=1), sal único por usuário. Não exige módulos nativos.
6. **Privacidade**: sem e-mail. Login por nome de usuário e senha.
7. **Cadastro**: só com código de convite definido no `.env`. Sem o código, o cadastro fica fechado.
8. **Proteções**: limite de 20 tentativas por 15 minutos em login e cadastro, mesma mensagem para
   usuário inexistente e senha errada, e o servidor escuta só em 127.0.0.1 por padrão.

## Consequências

- Não há recuperação de senha automática: quem esquecer a senha precisa que o administrador redefina.
- Para os amigos acessarem, o servidor vai precisar escutar na rede privada (Tailscale) e o app
  precisa de CORS e de telas de login (próximos blocos).
- Sessões expiradas ficam no banco até uma limpeza periódica ser implementada.
