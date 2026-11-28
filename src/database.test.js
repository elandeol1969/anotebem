import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { createDatabase } from './database.js'

function mockClient(responses) {
  const calls = []
  return {
    calls,
    from(table) {
      const call = { table, filters: [] }
      calls.push(call)
      const query = {
        select(columns) { call.select = columns; return query },
        insert(values) { call.insert = values; return query },
        update(values) { call.update = values; return query },
        delete() { call.delete = true; return query },
        eq(column, value) { call.filters.push([column, value]); return query },
        single() { call.single = true; return query },
        then(resolve, reject) { return Promise.resolve(responses.shift()).then(resolve, reject) },
      }
      return query
    },
  }
}

test('carrega somente os registros do negócio autenticado', async () => {
  const client = mockClient([
    { data: [{ id: 'business', nome: 'Loja' }] },
    { data: [{ id: 'client', email: 'cliente@example.test' }] },
    { data: [] },
    { data: [] },
  ])
  const user = await createDatabase(client).loadUser({ id: 'owner', email: 'dono@example.test' })
  assert.equal(user.clientes[0].email, 'cliente@example.test')
  assert.deepEqual(client.calls[0].filters, [['dono_id', 'owner']])
  for (const call of client.calls.slice(1)) assert.deepEqual(call.filters, [['negocio_id', 'business']])
})

test('cria negócio após a confirmação da conta com os dados do cadastro', async () => {
  const client = mockClient([
    { data: [] },
    { data: { id: 'business', nome: 'Loja' } },
    { data: [] }, { data: [] }, { data: [] },
  ])
  await createDatabase(client).loadUser({ id: 'owner', user_metadata: { nome_negocio: ' Loja ' } })
  assert.deepEqual(client.calls[1].insert, { dono_id: 'owner', nome: 'Loja' })
})

test('grava e altera dados no negócio correto e propaga erros', async () => {
  const failure = new Error('permissão negada')
  const client = mockClient([{ data: { id: 'client' } }, { data: null, error: failure }])
  const database = createDatabase(client)
  await database.save('clientes', 'business', { nome: 'Ana', email: 'ana@example.test' }, null)
  assert.deepEqual(client.calls[0].insert, { nome: 'Ana', email: 'ana@example.test', negocio_id: 'business' })
  await assert.rejects(database.save('clientes', 'business', { email: null }, 'client'), failure)
  assert.deepEqual(client.calls[1].filters, [['negocio_id', 'business'], ['id', 'client']])
})

test('exclui agendamentos vinculados apenas ao negócio e ao cliente ou serviço indicado', async () => {
  const client = mockClient([{ data: null }, { data: null }])
  const database = createDatabase(client)
  await database.removeRelated('clientes', 'business', 'client')
  await database.removeRelated('servicos', 'business', 'service')
  assert.deepEqual(client.calls[0].filters, [['negocio_id', 'business'], ['cliente_id', 'client']])
  assert.deepEqual(client.calls[1].filters, [['negocio_id', 'business'], ['servico_id', 'service']])
})

test('não escolhe silenciosamente entre vários negócios', async () => {
  const client = mockClient([{ data: [{ id: 'a' }, { id: 'b' }] }])
  await assert.rejects(createDatabase(client).loadUser({ id: 'owner' }), /mais de um negócio/)
})
