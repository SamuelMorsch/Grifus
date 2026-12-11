// Decide se uma página pode usar este servidor.
// - Sem origem: chamadas que não vêm de um navegador (como o PowerShell nos testes).
// - "null": o app instalado, que abre a interface a partir de um arquivo local.
// - Demais: só os endereços da lista CORS_ORIGINS (por padrão, o modo de desenvolvimento).
// O login usa um token no cabeçalho (e não cookies), então esta regra não abre brecha para
// outros sites agirem em nome de alguém.
export function isOriginAllowed(origin: string | undefined, allowedOrigins: string[]): boolean {
  if (origin === undefined) return true
  if (origin === 'null') return true

  return allowedOrigins.includes(origin)
}
