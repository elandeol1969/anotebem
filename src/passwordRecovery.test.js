import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { recoveryRedirectUrl, requestPasswordRecovery, updatePassword } from './passwordRecovery.js'

test('solicita link para o endereço da aplicação sem parâmetros ou fragmentos anteriores', async () => {
  let request
  const auth = { resetPasswordForEmail: async (...args) => { request = args; return { error: null } } }
  await requestPasswordRecovery(auth, '  Nome@Example.com ', 'https://example.test/app/?foo=bar#token')
  assert.deepEqual(request, ['nome@example.com', { redirectTo: 'https://example.test/app/?recuperar-senha=1' }])
})

test('mantém a origem local e propaga falha do envio', async () => {
  assert.equal(recoveryRedirectUrl('http://localhost:5173/'), 'http://localhost:5173/?recuperar-senha=1')
  const failure = new Error('Envio indisponível')
  await assert.rejects(requestPasswordRecovery({ resetPasswordForEmail: async () => ({ error: failure }) }, 'a@example.test', 'http://localhost:5173/'), failure)
})

test('valida a senha antes de atualizar e propaga erros do Supabase', async () => {
  const calls = []
  const auth = { updateUser: async (value) => { calls.push(value); return { error: null } } }
  await assert.rejects(updatePassword(auth, '12345', '12345'), /pelo menos 6/)
  await assert.rejects(updatePassword(auth, '123456', '654321'), /não coincidem/)
  assert.equal(calls.length, 0)
  await updatePassword(auth, '123456', '123456')
  assert.deepEqual(calls, [{ password: '123456' }])
  const failure = new Error('Sessão expirada')
  await assert.rejects(updatePassword({ updateUser: async () => ({ error: failure }) }, '123456', '123456'), failure)
})
