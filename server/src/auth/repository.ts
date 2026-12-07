import type { Pool } from 'pg'
import { AppError } from '../errors'
import type { AuthRepository, UserRecord } from './service'

interface UserRow {
  id: string
  username: string
  password_hash: string
  created_at: Date
}

const UNIQUE_VIOLATION = '23505'

function toUserRecord(row: UserRow): UserRecord {
  return {
    id: row.id,
    username: row.username,
    passwordHash: row.password_hash,
    createdAt: row.created_at
  }
}

// Versão do repositório que fala com o PostgreSQL de verdade.
export function createAuthRepository(pool: Pool): AuthRepository {
  return {
    async findUserByUsername(username) {
      const { rows } = await pool.query<UserRow>(
        'SELECT id, username, password_hash, created_at FROM users WHERE lower(username) = lower($1)',
        [username]
      )

      return rows[0] ? toUserRecord(rows[0]) : null
    },

    async createUser({ username, passwordHash }) {
      try {
        const { rows } = await pool.query<UserRow>(
          'INSERT INTO users (username, password_hash) VALUES ($1, $2) RETURNING id, username, password_hash, created_at',
          [username, passwordHash]
        )

        return toUserRecord(rows[0])
      } catch (error) {
        // Duas pessoas criando o mesmo nome ao mesmo tempo: o banco garante que só uma consegue.
        if (
          typeof error === 'object' &&
          error !== null &&
          'code' in error &&
          error.code === UNIQUE_VIOLATION
        ) {
          throw new AppError(409, 'username_taken', 'Este nome de usuário já está em uso.')
        }

        throw error
      }
    },

    async createSession({ userId, tokenHash, expiresAt }) {
      await pool.query(
        'INSERT INTO sessions (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
        [userId, tokenHash, expiresAt]
      )
    },

    async findUserBySessionToken(tokenHash, now) {
      const { rows } = await pool.query<UserRow>(
        `SELECT u.id, u.username, u.password_hash, u.created_at
           FROM sessions s
           JOIN users u ON u.id = s.user_id
          WHERE s.token_hash = $1 AND s.expires_at > $2`,
        [tokenHash, now]
      )

      return rows[0] ? toUserRecord(rows[0]) : null
    },

    async deleteSession(tokenHash) {
      await pool.query('DELETE FROM sessions WHERE token_hash = $1', [tokenHash])
    }
  }
}
