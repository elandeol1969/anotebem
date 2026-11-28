const initializations = new Map()

function resultOrThrow({ data, error }) {
  if (error) throw error
  return data
}

export function createDatabase(client) {
  async function load(user) {
    let business = resultOrThrow(await client.from('negocios').select('id, nome').eq('dono_id', user.id))
    if (business.length > 1) throw new Error('Esta conta possui mais de um negócio. A seleção de negócio ainda não está disponível.')
    if (!business.length) {
      const name = user.user_metadata?.nome_negocio?.trim()
      if (!name) throw new Error('Nenhum negócio foi encontrado para esta conta. Cadastre uma conta com o nome do negócio.')
      business = [resultOrThrow(await client.from('negocios').insert({ dono_id: user.id, nome: name }).select('id, nome').single())]
    }
    const negocio = business[0]
    const results = await Promise.all(['clientes', 'servicos', 'agendamentos'].map((table) =>
      client.from(table).select('*').eq('negocio_id', negocio.id),
    ))
    const [clientes, servicos, agendamentos] = results.map(resultOrThrow)
    return { id: user.id, email: user.email, negocio, clientes, servicos, agendamentos }
  }

  function loadUser(user) {
    if (!initializations.has(user.id)) {
      const promise = load(user).finally(() => initializations.delete(user.id))
      initializations.set(user.id, promise)
    }
    return initializations.get(user.id)
  }

  async function save(table, negocioId, values, id) {
    const query = id
      ? client.from(table).update(values).eq('negocio_id', negocioId).eq('id', id)
      : client.from(table).insert({ ...values, negocio_id: negocioId })
    return resultOrThrow(await query.select().single())
  }

  async function remove(table, negocioId, id) {
    return resultOrThrow(await client.from(table).delete().eq('negocio_id', negocioId).eq('id', id).select().single())
  }

  async function removeRelated(table, negocioId, id) {
    const column = table === 'clientes' ? 'cliente_id' : 'servico_id'
    resultOrThrow(await client.from('agendamentos').delete().eq('negocio_id', negocioId).eq(column, id))
  }

  return { loadUser, save, remove, removeRelated }
}
