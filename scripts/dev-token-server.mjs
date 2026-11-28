// Servidor de token SOMENTE para desenvolvimento local.
// Faz o papel que o backend terá no futuro: entregar um token para quem quer entrar numa sala.
// Usa a chave e o segredo do modo de desenvolvimento do LiveKit (livekit-server --dev).
import { createServer } from 'node:http'
import { AccessToken } from 'livekit-server-sdk'

const PORT = 3001
const API_KEY = 'devkey'
const API_SECRET = 'secret'

const server = createServer(async (request, response) => {
  // Permite que a interface (outra origem) consulte este servidor.
  response.setHeader('Access-Control-Allow-Origin', '*')
  response.setHeader('Access-Control-Allow-Headers', '*')

  if (request.method === 'OPTIONS') {
    response.writeHead(204)
    response.end()
    return
  }

  const url = new URL(request.url ?? '/', `http://${request.headers.host}`)

  if (url.pathname !== '/token') {
    response.writeHead(404)
    response.end('Não encontrado')
    return
  }

  const identity = url.searchParams.get('identity')
  const room = url.searchParams.get('room')

  if (!identity || !room) {
    response.writeHead(400)
    response.end('Informe identity e room')
    return
  }

  const accessToken = new AccessToken(API_KEY, API_SECRET, { identity, ttl: '2h' })
  accessToken.addGrant({ roomJoin: true, room })

  response.writeHead(200, { 'Content-Type': 'application/json' })
  response.end(JSON.stringify({ token: await accessToken.toJwt() }))
})

// Escuta só neste computador.
server.listen(PORT, '127.0.0.1', () => {
  console.log(`Servidor de token em http://localhost:${PORT}/token (somente desenvolvimento)`)
})
