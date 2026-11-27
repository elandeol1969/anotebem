import { useEffect, useRef, useState } from 'react'
import { createAccount, loadData, saveData, verifyPassword } from './storage'
import { formatPhone, PHONE_PATTERN } from './phone'
import { isAppointmentInFuture, minimumAppointmentDateTime } from './appointmentDate'
import './App.css'

const emptyClient = { nome: '', telefone: '', email: '' }
const emptyService = { nome: '', duracao_minutos: '', preco: '' }
const emptyAppointment = { cliente_id: '', servico_id: '', data_hora: '' }
const NAME_MAX_LENGTH = 40
const nameCollator = new Intl.Collator('pt-BR', { sensitivity: 'base' })

const icons = {
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v4M17 3v4M3 10h18m-12 5 2 2 4-4" /></>,
  clientes: <><circle cx="12" cy="8" r="3" /><path d="M5 20a7 7 0 0 1 14 0Z" /></>,
  servicos: <><circle cx="6" cy="6" r="2" /><circle cx="6" cy="18" r="2" /><path d="m8 7 12 10M8 17 20 7" /></>,
  list: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
  close: <><path d="M6 6l12 12M18 6 6 18" /></>,
  edit: <><path d="m4 20 4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4ZM13.5 7.5l3 3" /></>,
  trash: <><path d="M4 7h16M10 4h4M6 7l1 13h10l1-13M10 11v5m4-5v5" /></>,
  logout: <><path d="M10 4H5v16h5M14 8l4 4-4 4m4-4H9" /></>,
}

function Icon({ name, size = 20 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>
}

function Brand() {
  return <div className="brand"><span className="brand-icon"><Icon name="calendar" /></span><span>Anote<span>Bem</span></span></div>
}

function PanelTitle({ icon, title, children }) {
  return <div className="panel-title"><span className="title-icon"><Icon name={icon} size={19} /></span><h2>{title}</h2>{children}</div>
}

function Auth({ onLogin }) {
  const [register, setRegister] = useState(false)
  const [fields, setFields] = useState({ nome: '', email: '', senha: '', confirmacao: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  function change(event) {
    setFields({ ...fields, [event.target.name]: event.target.value })
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const email = fields.email.trim().toLowerCase()
      const data = loadData()
      if (register) {
        if (!fields.nome.trim()) throw new Error('Informe o nome do negócio.')
        if (fields.senha.length < 6) throw new Error('A senha deve ter pelo menos 6 caracteres.')
        if (fields.senha !== fields.confirmacao) throw new Error('As senhas não coincidem.')
        if (data.users.some((user) => user.email === email)) throw new Error('Já existe uma conta com este e-mail neste navegador.')
        const user = await createAccount(email, fields.senha, fields.nome.trim())
        saveData({ ...data, users: [...data.users, user] })
        onLogin(user.id)
      } else {
        const user = data.users.find((item) => item.email === email)
        if (!user || !(await verifyPassword(fields.senha, user))) throw new Error('E-mail ou senha inválidos.')
        onLogin(user.id)
      }
    } catch (err) {
      setError(err.message || 'Não foi possível acessar a conta.')
    } finally {
      setBusy(false)
    }
  }

  function toggle() {
    setRegister(!register)
    setError('')
    setFields({ nome: '', email: '', senha: '', confirmacao: '' })
  }

  return <main className="auth-page">
    <div className="auth-card">
      <Brand />
      <h1>{register ? 'Criar sua conta' : 'Entrar em sua conta'}</h1>
      <p className="auth-subtitle">{register ? 'Comece a organizar seus atendimentos.' : 'Gestão simples e rápida para seus atendimentos.'}</p>
      <form onSubmit={submit} className="form">
        {register && <label>Nome do negócio<input name="nome" value={fields.nome} onChange={change} maxLength="80" placeholder="Nome do negócio" required /></label>}
        <label>E-mail<input name="email" type="email" value={fields.email} onChange={change} placeholder="seu@email.com" autoComplete="email" required /></label>
        <label>Senha<input name="senha" type="password" value={fields.senha} onChange={change} placeholder="Senha" autoComplete={register ? 'new-password' : 'current-password'} required /></label>
        {register && <label>Confirmar senha<input name="confirmacao" type="password" value={fields.confirmacao} onChange={change} placeholder="Confirme sua senha" autoComplete="new-password" required /></label>}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? 'Aguarde...' : register ? 'Criar conta' : 'Entrar'}</button>
        <button className="secondary" type="button" onClick={toggle}>{register ? 'Já tenho uma conta' : 'Criar conta'}</button>
      </form>
      <p className="local-note">Protótipo local: dados disponíveis apenas neste navegador. Não use uma senha importante.</p>
    </div>
  </main>
}

function App() {
  const [data, setData] = useState(() => {
    try { return loadData() } catch { return null }
  })
  const [userId, setUserId] = useState(null)
  const [tab, setTab] = useState('agendamentos')
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButton = useRef(null)
  const [client, setClient] = useState(emptyClient)
  const [phoneTouched, setPhoneTouched] = useState(false)
  const [service, setService] = useState(emptyService)
  const [appointment, setAppointment] = useState(emptyAppointment)
  const [minimumAppointment, setMinimumAppointment] = useState(minimumAppointmentDateTime)
  const [editing, setEditing] = useState(null)
  const [showDirectory, setShowDirectory] = useState(false)
  const [search, setSearch] = useState('')
  const [message, setMessage] = useState(null)

  useEffect(() => {
    const refreshMinimum = () => setMinimumAppointment(minimumAppointmentDateTime())
    const timer = window.setInterval(refreshMinimum, 1000)
    window.addEventListener('focus', refreshMinimum)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', refreshMinimum)
    }
  }, [])

  if (!data) return <main className="auth-page"><div className="auth-card"><h1>Não foi possível ler os dados locais.</h1><p>Verifique o armazenamento do navegador e recarregue a página. Seus dados não foram alterados.</p></div></main>
  const user = data.users.find((item) => item.id === userId)

  function login(id) {
    setData(loadData())
    setUserId(id)
  }

  if (!user) return <Auth onLogin={login} />
  const clients = user.clientes
  const services = user.servicos
  const appointments = [...user.agendamentos].sort((a, b) => a.data_hora.localeCompare(b.data_hora))

  function updateUser(next, success) {
    const updated = { ...data, users: data.users.map((item) => item.id === user.id ? next : item) }
    try {
      saveData(updated)
      setData(updated)
      setMessage({ text: success, error: false })
      return true
    } catch {
      setMessage({ text: 'Não foi possível salvar. Verifique o armazenamento do navegador.', error: true })
      return false
    }
  }

  function switchTab(next) {
    setTab(next)
    setMenuOpen(false)
    setEditing(null)
    setClient(emptyClient)
    setPhoneTouched(false)
    setService(emptyService)
    setAppointment(emptyAppointment)
    setShowDirectory(false)
    setSearch('')
    setMessage(null)
  }

  function submitClient(event) {
    event.preventDefault()
    if (!client.nome.trim()) return setMessage({ text: 'Informe o nome do cliente.', error: true })
    if (client.telefone && !PHONE_PATTERN.test(client.telefone)) {
      setPhoneTouched(true)
      return
    }
    const record = { ...client, nome: client.nome.trim(), telefone: client.telefone.trim(), email: client.email.trim(), id: editing || crypto.randomUUID() }
    const next = editing ? clients.map((item) => item.id === editing ? record : item) : [...clients, record]
    if (updateUser({ ...user, clientes: next }, editing ? 'Cliente atualizado.' : 'Cliente cadastrado.')) {
      setClient(emptyClient); setPhoneTouched(false); setEditing(null)
    }
  }

  function changePhone(event) {
    const input = event.target
    const digitsBeforeCursor = input.value.slice(0, input.selectionStart).replace(/\D/g, '').length
    const formatted = formatPhone(input.value)
    let cursor = 0
    let digits = 0
    while (cursor < formatted.length && digits < digitsBeforeCursor) {
      if (/\d/.test(formatted[cursor])) digits++
      cursor++
    }
    input.value = formatted
    input.setSelectionRange(cursor, cursor)
    setClient({ ...client, telefone: formatted })
  }

  function phoneKeyDown(event) {
    const input = event.currentTarget
    const start = input.selectionStart
    const end = input.selectionEnd
    if (start !== end) return
    if (event.key === 'Backspace' && start > 0 && /\D/.test(input.value[start - 1])) {
      let index = start - 1
      while (index >= 0 && /\D/.test(input.value[index])) index--
      if (index >= 0) input.setSelectionRange(index, start)
    } else if (event.key === 'Delete' && end < input.value.length && /\D/.test(input.value[end])) {
      let index = end
      while (index < input.value.length && /\D/.test(input.value[index])) index++
      if (index < input.value.length) input.setSelectionRange(end, index + 1)
    }
  }

  function submitService(event) {
    event.preventDefault()
    const duration = Number(service.duracao_minutos)
    const price = Number(service.preco)
    if (!service.nome.trim() || !Number.isInteger(duration) || duration <= 0 || service.preco === '' || !Number.isFinite(price) || price < 0) {
      return setMessage({ text: 'Informe um nome, duração válida e preço não negativo.', error: true })
    }
    const record = { ...service, nome: service.nome.trim(), duracao_minutos: duration, preco: price, id: editing || crypto.randomUUID() }
    const next = editing ? services.map((item) => item.id === editing ? record : item) : [...services, record]
    if (updateUser({ ...user, servicos: next }, editing ? 'Serviço atualizado.' : 'Serviço cadastrado.')) {
      setService(emptyService); setEditing(null)
    }
  }

  function submitAppointment(event) {
    event.preventDefault()
    if (!clients.some((item) => item.id === appointment.cliente_id) || !services.some((item) => item.id === appointment.servico_id) || !appointment.data_hora || Number.isNaN(new Date(appointment.data_hora).getTime())) {
      return setMessage({ text: 'Selecione um cliente, um serviço e uma data e hora válidas.', error: true })
    }
    if (!isAppointmentInFuture(appointment.data_hora)) {
      return setMessage({ text: 'Selecione uma data e hora a partir do momento atual.', error: true })
    }
    const record = { ...appointment, id: editing || crypto.randomUUID(), status: 'agendado' }
    const next = editing ? user.agendamentos.map((item) => item.id === editing ? record : item) : [...user.agendamentos, record]
    if (updateUser({ ...user, agendamentos: next }, editing ? 'Agendamento atualizado.' : 'Agendamento criado.')) {
      setAppointment(emptyAppointment); setEditing(null)
    }
  }

  function remove(kind, record) {
    const related = kind === 'clientes' ? user.agendamentos.filter((item) => item.cliente_id === record.id).length : kind === 'servicos' ? user.agendamentos.filter((item) => item.servico_id === record.id).length : 0
    const label = kind === 'clientes' ? `o cliente "${record.nome}"` : kind === 'servicos' ? `o serviço "${record.nome}"` : 'este agendamento'
    const warning = related ? ` ${related} agendamento(s) vinculado(s) também serão excluídos.` : ''
    if (!window.confirm(`Excluir ${label}?${warning}`)) return
    const next = { ...user, [kind]: user[kind].filter((item) => item.id !== record.id) }
    if (kind === 'clientes') next.agendamentos = user.agendamentos.filter((item) => item.cliente_id !== record.id)
    if (kind === 'servicos') next.agendamentos = user.agendamentos.filter((item) => item.servico_id !== record.id)
    if (updateUser(next, 'Registro excluído.') && editing === record.id) {
      setEditing(null); setClient(emptyClient); setService(emptyService); setAppointment(emptyAppointment)
    }
  }

  function editAppointment(item) {
    switchTab('agendamentos')
    setAppointment({ cliente_id: item.cliente_id, servico_id: item.servico_id, data_hora: item.data_hora })
    setEditing(item.id)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const directory = tab === 'clientes' ? clients : services
  const filtered = directory.filter((item) => item.nome.toLocaleLowerCase('pt-BR').includes(search.toLocaleLowerCase('pt-BR')))

  return <div className="app">
    <header className="topbar" onKeyDown={(event) => {
      if (event.key === 'Escape' && menuOpen) {
        setMenuOpen(false)
        menuButton.current?.focus()
      }
    }}><div className="topbar-inner">
      <Brand />
      <nav id="main-navigation" className={menuOpen ? 'menu-open' : ''} aria-label="Navegação principal">
        <button className={tab === 'agendamentos' ? 'active' : ''} onClick={() => { switchTab('agendamentos'); if (menuOpen) menuButton.current?.focus() }}>Novo Agendamento</button>
        <button className={tab === 'clientes' ? 'active' : ''} onClick={() => { switchTab('clientes'); if (menuOpen) menuButton.current?.focus() }}>Cadastro de Clientes</button>
        <button className={tab === 'servicos' ? 'active' : ''} onClick={() => { switchTab('servicos'); if (menuOpen) menuButton.current?.focus() }}>Cadastro de Serviços</button>
        <span className="mobile-email">{user.email}</span>
      </nav>
      <div className="account"><span title={user.email}>{user.email}</span><button className="logout" onClick={() => { setUserId(null); switchTab('agendamentos') }}><Icon name="logout" size={17} /> Sair</button></div>
      <button ref={menuButton} className="menu-toggle" type="button" aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'} aria-expanded={menuOpen} aria-controls="main-navigation" onClick={() => setMenuOpen(!menuOpen)}><Icon name={menuOpen ? 'close' : 'list'} size={22} /></button>
    </div></header>
    <main className="workspace">
      <div className="workspace-heading"><div><p className="eyebrow">SUA AGENDA, MAIS SIMPLES</p><h1>Olá, {user.negocio.nome} <span>✦</span></h1><p>Organize seus atendimentos em um só lugar.</p></div><div className="local-badge"><span /> Dados salvos neste navegador</div></div>
      {message && <div className={message.error ? 'notice error-notice' : 'notice'} role="status">{message.text}<button onClick={() => setMessage(null)} aria-label="Fechar mensagem">×</button></div>}
      <div className="columns">
        <section className="panel form-panel">
          <PanelTitle icon={tab === 'agendamentos' ? 'calendar' : tab} title={tab === 'agendamentos' ? (editing ? 'Editar agendamento' : 'Novo agendamento') : tab === 'clientes' ? (editing ? 'Editar cliente' : 'Cadastro de clientes') : (editing ? 'Editar serviço' : 'Cadastro de serviços')} />
          <div className="panel-body">
            {tab === 'agendamentos' && <form className="form" onSubmit={submitAppointment}>
              {(!clients.length || !services.length) && <div className="hint">Para agendar, cadastre primeiro {!clients.length && !services.length ? 'um cliente e um serviço' : !clients.length ? 'um cliente' : 'um serviço'}.</div>}
              <label>Cliente<select value={appointment.cliente_id} onChange={(e) => setAppointment({ ...appointment, cliente_id: e.target.value })} required><option value="">Selecione o cliente</option>{[...clients].sort((a, b) => nameCollator.compare(a.nome, b.nome)).map((item) => <option key={item.id} value={item.id}>{item.nome}</option>)}</select></label>
              <label>Serviço<select value={appointment.servico_id} onChange={(e) => setAppointment({ ...appointment, servico_id: e.target.value })} required><option value="">Selecione o serviço</option>{[...services].sort((a, b) => nameCollator.compare(a.nome, b.nome)).map((item) => <option key={item.id} value={item.id}>{item.nome}</option>)}</select></label>
              <label>Data e hora <span className="label-detail">(horário do dispositivo)</span><input type="datetime-local" min={minimumAppointment} onFocus={() => setMinimumAppointment(minimumAppointmentDateTime())} value={appointment.data_hora} onChange={(e) => setAppointment({ ...appointment, data_hora: e.target.value })} required /></label>
              <button className="primary" disabled={!clients.length || !services.length}>{editing ? 'Salvar alterações' : 'Agendar'}</button>
              {editing && <button type="button" className="secondary" onClick={() => { setEditing(null); setAppointment(emptyAppointment) }}>Cancelar edição</button>}
            </form>}
            {tab === 'clientes' && <form className="form" onSubmit={submitClient}>
              <button type="button" className="secondary directory-toggle" onClick={() => setShowDirectory(!showDirectory)}>{showDirectory ? 'Ocultar clientes' : 'Localizar clientes'} <span>{clients.length}</span></button>
              <div className="name-field"><label>Nome do cliente<input value={client.nome} onChange={(e) => setClient({ ...client, nome: e.target.value })} maxLength={NAME_MAX_LENGTH} placeholder="Máximo de 40 caracteres" aria-describedby="client-name-limit" required /></label><span id="client-name-limit" className="error name-limit" role="status">{client.nome.length >= NAME_MAX_LENGTH ? 'Limite de 40 caracteres atingido.' : ''}</span></div>
              <div className="name-field"><label>Telefone <span className="label-detail">(opcional)</span><input type="tel" inputMode="numeric" autoComplete="tel-national" value={client.telefone} onChange={changePhone} onKeyDown={phoneKeyDown} onBlur={() => setPhoneTouched(true)} placeholder="(XX) XXXXX-XXXX" aria-describedby="client-phone-error" aria-invalid={phoneTouched && !!client.telefone && !PHONE_PATTERN.test(client.telefone)} /></label><span id="client-phone-error" className="error name-limit" role="status">{phoneTouched && client.telefone && !PHONE_PATTERN.test(client.telefone) ? 'Informe um telefone com DDD e 11 dígitos: (XX) XXXXX-XXXX.' : ''}</span></div>
              <label>E-mail <span className="label-detail">(opcional)</span><input type="email" value={client.email} onChange={(e) => setClient({ ...client, email: e.target.value })} placeholder="cliente@email.com" /></label>
              <button className="primary">{editing ? 'Salvar alterações' : 'Cadastrar cliente'}</button>
              {editing && <button type="button" className="secondary" onClick={() => { setEditing(null); setClient(emptyClient); setPhoneTouched(false) }}>Cancelar edição</button>}
            </form>}
            {tab === 'servicos' && <form className="form" onSubmit={submitService}>
              <button type="button" className="secondary directory-toggle" onClick={() => setShowDirectory(!showDirectory)}>{showDirectory ? 'Ocultar serviços' : 'Localizar serviços'} <span>{services.length}</span></button>
              <div className="name-field"><label>Nome do serviço<input value={service.nome} onChange={(e) => setService({ ...service, nome: e.target.value })} maxLength={NAME_MAX_LENGTH} placeholder="Máximo de 40 caracteres" aria-describedby="service-name-limit" required /></label><span id="service-name-limit" className="error name-limit" role="status">{service.nome.length >= NAME_MAX_LENGTH ? 'Limite de 40 caracteres atingido.' : ''}</span></div>
              <label>Duração (minutos)<input type="number" min="1" step="1" value={service.duracao_minutos} onChange={(e) => setService({ ...service, duracao_minutos: e.target.value })} placeholder="Ex.: 60" required /></label>
              <label>Preço (R$)<input type="number" min="0" step="0.01" value={service.preco} onChange={(e) => setService({ ...service, preco: e.target.value })} placeholder="Ex.: 150,00" required /></label>
              <button className="primary">{editing ? 'Salvar alterações' : 'Cadastrar serviço'}</button>
              {editing && <button type="button" className="secondary" onClick={() => { setEditing(null); setService(emptyService) }}>Cancelar edição</button>}
            </form>}
            {tab !== 'agendamentos' && showDirectory && <div className="directory">
              <label className="search-label">Buscar por nome<input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Digite para buscar" /></label>
              {!filtered.length && <p className="muted">Nenhum registro encontrado.</p>}
              {filtered.map((item) => <div className="directory-item" key={item.id}><div><strong>{item.nome}</strong><small>{tab === 'clientes' ? (item.telefone || item.email || 'Sem contato informado') : `${item.duracao_minutos} min · ${Number(item.preco).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}`}</small></div><div className="actions"><button type="button" className="icon-button" aria-label={`Editar ${item.nome}`} onClick={() => { setEditing(item.id); if (tab === 'clientes') { setPhoneTouched(false); setClient({ ...item, telefone: /^\d{11}$/.test(item.telefone) ? formatPhone(item.telefone) : item.telefone }) } else { setService(item) }; window.scrollTo({ top: 0, behavior: 'smooth' }) }}><Icon name="edit" size={17} /></button><button type="button" className="icon-button" aria-label={`Excluir ${item.nome}`} onClick={() => remove(tab, item)}><Icon name="trash" size={17} /></button></div></div>)}
            </div>}
          </div>
        </section>
        <section className="panel schedule-panel">
          <PanelTitle icon="list" title="Agendamentos"><span className="count">{appointments.length} {appointments.length === 1 ? 'horário' : 'horários'}</span></PanelTitle>
          <div className="panel-body schedule-list">
            {!appointments.length && <div className="empty"><span className="empty-icon"><Icon name="calendar" size={25} /></span><h3>Sua agenda está livre</h3><p>Seus próximos agendamentos aparecerão aqui.</p></div>}
            {appointments.map((item) => {
              const clientName = clients.find((clientItem) => clientItem.id === item.cliente_id)?.nome || 'Cliente indisponível'
              const serviceName = services.find((serviceItem) => serviceItem.id === item.servico_id)?.nome || 'Serviço indisponível'
              return <article className="appointment" key={item.id}><div className="appointment-info"><strong>{clientName}</strong><span>{serviceName}</span></div><time dateTime={item.data_hora}>{new Date(item.data_hora).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</time><div className="actions"><button className="icon-button" aria-label={`Editar agendamento de ${clientName}`} onClick={() => editAppointment(item)}><Icon name="edit" size={18} /></button><button className="icon-button" aria-label={`Excluir agendamento de ${clientName}`} onClick={() => remove('agendamentos', item)}><Icon name="trash" size={18} /></button></div></article>
            })}
          </div>
        </section>
      </div>
      <footer><span className="footer-brand">Anote<span>Bem</span></span> <b>·</b> &copy;2026 - Mais tempo para o que importa.</footer>
    </main>
  </div>
}

export default App
