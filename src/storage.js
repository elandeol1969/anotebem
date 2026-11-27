const STORAGE_KEY = 'plusamais.v1'
const ITERATIONS = 100000

export function loadData() {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return { users: [] }
  const data = JSON.parse(raw)
  if (!data || !Array.isArray(data.users)) throw new Error('Dados locais inválidos.')
  return data
}

export function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

async function passwordHash(password, salt) {
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: new Uint8Array(salt), iterations: ITERATIONS, hash: 'SHA-256' }, key, 256)
  return Array.from(new Uint8Array(bits))
}

export async function createAccount(email, password, businessName) {
  const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)))
  return {
    id: crypto.randomUUID(),
    email,
    salt,
    passwordHash: await passwordHash(password, salt),
    negocio: { id: crypto.randomUUID(), nome: businessName },
    clientes: [],
    servicos: [],
    agendamentos: [],
  }
}

export async function verifyPassword(password, user) {
  const hash = await passwordHash(password, user.salt)
  return hash.length === user.passwordHash.length && hash.every((value, index) => value === user.passwordHash[index])
}
