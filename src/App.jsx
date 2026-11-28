import { useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'
import { createDatabase } from './database'
import { formatPhone, PHONE_PATTERN } from './phone'
import { isAppointmentInFuture, minimumAppointmentDateTime, toLocalDateTime } from './appointmentDate'
import { requestPasswordRecovery, updatePassword } from './passwordRecovery'
import './App.css'

const emptyClient = { nome: '', telefone: '', email: '' }
const emptyService = { nome: '', duracao_minutos: '', preco: '' }
const emptyAppointment = { cliente_id: '', servico_id: '', data_hora: '' }
const NAME_MAX_LENGTH = 40
const nameCollator = new Intl.Collator('pt-BR', { sensitivity: 'base' })
const database = supabase && createDatabase(supabase)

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

function Auth() {
  const [register, setRegister] = useState(false)
  const [forgotPassword, setForgotPassword] = useState(false)
  const [fields, setFields] = useState({ nome: '', email: '', senha: '', confirmacao: '' })
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  function change(event) {
    setFields({ ...fields, [event.target.name]: event.target.value })
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    setBusy(true)
    try {
      const email = fields.email.trim().toLowerCase()
      if (forgotPassword) {
        await requestPasswordRecovery(supabase.auth, email, window.location.href)
        setNotice('Se existir uma conta para este e-mail, você receberá um link para redefinir sua senha.')
      } else if (register) {
        if (!fields.nome.trim()) throw new Error('Informe o nome do negócio.')
        if (fields.senha.length < 6) throw new Error('A senha deve ter pelo menos 6 caracteres.')
        if (fields.senha !== fields.confirmacao) throw new Error('As senhas não coincidem.')
        const { data, error } = await supabase.auth.signUp({
          email, password: fields.senha, options: { data: { nome_negocio: fields.nome.trim() } },
        })
        if (error) throw error
        if (!data.session) setNotice('Confira seu e-mail para confirmar a conta. Depois, entre com seu e-mail e senha.')
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password: fields.senha })
        if (error) throw error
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
    setNotice('')
    setFields({ nome: '', email: '', senha: '', confirmacao: '' })
  }

  function changeRecoveryMode(next) {
    setForgotPassword(next)
    setError('')
    setNotice('')
    setFields((previous) => ({ ...previous, senha: '', confirmacao: '' }))
  }

  return <main className="auth-page">
    <div className="auth-card">
      <Brand />
      <h1>{forgotPassword ? 'Recuperar senha' : register ? 'Criar sua conta' : 'Entrar em sua conta'}</h1>
      <p className="auth-subtitle">{forgotPassword ? 'Informe seu e-mail para receber um link de recuperação.' : register ? 'Comece a organizar seus atendimentos.' : 'Gestão simples e rápida para seus atendimentos.'}</p>
      <form onSubmit={submit} className="form">
        {register && !forgotPassword && <label>Nome do negócio<input name="nome" value={fields.nome} onChange={change} maxLength="80" placeholder="Nome do negócio" required /></label>}
        <label>E-mail<input name="email" type="email" value={fields.email} onChange={change} placeholder="seu@email.com" autoComplete="email" required /></label>
        {!forgotPassword && <label>Senha<input name="senha" type="password" value={fields.senha} onChange={change} placeholder="Senha" autoComplete={register ? 'new-password' : 'current-password'} required /></label>}
        {register && !forgotPassword && <label>Confirmar senha<input name="confirmacao" type="password" value={fields.confirmacao} onChange={change} placeholder="Confirme sua senha" autoComplete="new-password" required /></label>}
        {!register && !forgotPassword && <button className="forgot-password" type="button" disabled={busy} onClick={() => changeRecoveryMode(true)}>Esqueceu sua senha?</button>}
        {error && <p className="error" role="alert">{error}</p>}
        {notice && <p role="status">{notice}</p>}
        <button className="primary" disabled={busy}>{busy ? 'Aguarde...' : forgotPassword ? 'Enviar link de recuperação' : register ? 'Criar conta' : 'Entrar'}</button>
        {forgotPassword
          ? <button className="secondary" type="button" disabled={busy} onClick={() => changeRecoveryMode(false)}>Voltar para entrar</button>
          : <button className="secondary" type="button" disabled={busy} onClick={toggle}>{register ? 'Já tenho uma conta' : 'Criar conta'}</button>}
      </form>
      <p className="local-note">Seus dados são armazenados no Supabase.</p>
    </div>
  </main>
}

function PasswordRecovery({ onFinish }) {
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [complete, setComplete] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      await updatePassword(supabase.auth, password, confirmation)
      setPassword('')
      setConfirmation('')
      setComplete(true)
    } catch (err) {
      setError(err.message || 'Não foi possível atualizar a senha.')
    } finally {
      setBusy(false)
    }
  }

  return <main className="auth-page"><div className="auth-card">
    <Brand />
    <h1>{complete ? 'Senha atualizada' : 'Definir nova senha'}</h1>
    {complete
      ? <><p className="auth-subtitle" role="status">Sua senha foi alterada com sucesso.</p><button className="primary recovery-continue" onClick={onFinish}>Acessar agenda</button></>
      : <><p className="auth-subtitle">Escolha uma senha com pelo menos 6 caracteres.</p><form className="form" onSubmit={submit}>
        <label>Nova senha<input type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
        <label>Confirmar nova senha<input type="password" autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} required /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? 'Aguarde...' : 'Salvar nova senha'}</button>
      </form></>}
  </div></main>
}

function App() {
  const [session, setSession] = useState(undefined)
  const [user, setUser] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [loading, setLoading] = useState(false)
  const [retry, setRetry] = useState(0)
  const [recovery, setRecovery] = useState(() => new URL(window.location.href).searchParams.get('recuperar-senha') === '1' ? 'waiting' : null)
  const [recoveryError, setRecoveryError] = useState('')

  useEffect(() => {
    if (!supabase) return
    let active = true
    let authEventReceived = false
    let recoveryEventReceived = false
    let recoveryTimer
    const recoveryRequested = new URL(window.location.href).searchParams.get('recuperar-senha') === '1'
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (active) {
        authEventReceived = true
        setSession(nextSession)
        if (event === 'PASSWORD_RECOVERY' && nextSession) {
          recoveryEventReceived = true
          const url = new URL(window.location.href)
          url.searchParams.set('recuperar-senha', '1')
          window.history.replaceState({ ...window.history.state, recoveryUserId: nextSession.user.id }, '', url)
          setRecovery('ready')
        } else if (event === 'SIGNED_OUT' && recoveryRequested) {
          setRecovery('invalid')
        }
      }
    })
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active || authEventReceived) return
      if (error) {
        setLoadError(error.message)
        setSession(null)
      } else {
        setSession(data.session)
      }
    }).catch((error) => {
      if (active && !authEventReceived) {
        setLoadError(error.message || 'Erro desconhecido ao restaurar a sessão.')
        setSession(null)
      }
    })
    if (recoveryRequested) {
      supabase.auth.initialize().then(async ({ error }) => {
        if (!active || recoveryEventReceived) return
        if (error) {
          if (error.name === 'AuthImplicitGrantRedirectError') {
            setRecovery('invalid')
          } else {
            setRecoveryError(error.message)
            setRecovery('error')
          }
          return
        }
        const { data, error: sessionError } = await supabase.auth.getSession()
        if (!active || recoveryEventReceived) return
        if (sessionError) {
          setRecoveryError(sessionError.message)
          setRecovery('error')
        } else if (data.session && window.history.state?.recoveryUserId === data.session.user.id) {
          setRecovery('ready')
        } else {
          recoveryTimer = window.setTimeout(() => {
            if (active && !recoveryEventReceived) setRecovery('invalid')
          }, 0)
        }
      }).catch((error) => {
        if (active && !recoveryEventReceived) {
          setRecoveryError(error.message || 'Erro desconhecido ao verificar o link.')
          setRecovery('error')
        }
      })
    }
    return () => { active = false; window.clearTimeout(recoveryTimer); subscription.unsubscribe() }
  }, [])

  useEffect(() => {
    if (!session || recovery) return
    let active = true
    database.loadUser(session.user).then((nextUser) => {
      if (active) { setUser(nextUser); setLoadError(''); setLoading(false) }
    }).catch((error) => {
      if (active) { setLoadError(error.message); setLoading(false) }
    })
    return () => { active = false }
  }, [session, retry, recovery])

  function finishRecovery() {
    const url = new URL(window.location.href)
    url.searchParams.delete('recuperar-senha')
    url.hash = ''
    const state = { ...window.history.state }
    delete state.recoveryUserId
    window.history.replaceState(state, '', url)
    setRecovery(null)
  }

  async function logout() {
    const { error } = await supabase.auth.signOut()
    if (error) {
      setLoadError(error.message)
    } else {
      setUser(null)
      setLoadError('')
    }
  }

  if (!supabase) return <main className="auth-page"><div className="auth-card"><h1>Supabase não configurado.</h1><p>Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY e reinicie a aplicação.</p></div></main>
  if (recovery === 'waiting') return <main className="auth-page"><p>Verificando link de recuperação...</p></main>
  if (recovery === 'error') return <main className="auth-page"><div className="auth-card"><h1>Não foi possível verificar o link</h1><p className="auth-subtitle" role="alert">{recoveryError}</p><div className="form"><button className="primary" onClick={() => window.location.reload()}>Tentar novamente</button><button className="secondary" onClick={finishRecovery}>Voltar ao aplicativo</button></div></div></main>
  if (recovery === 'invalid' || (recovery === 'ready' && !session)) return <main className="auth-page"><div className="auth-card"><h1>Link inválido ou expirado</h1><p className="auth-subtitle" role="alert">Solicite um novo link de recuperação na tela de entrada.</p><button className="primary recovery-continue" onClick={finishRecovery}>Voltar ao aplicativo</button></div></main>
  if (recovery === 'ready') return <PasswordRecovery onFinish={finishRecovery} />
  if (session === undefined) return <main className="auth-page"><p>Carregando conta...</p></main>
  if (!session) return <>{loadError && <p className="error" role="alert">Não foi possível restaurar a sessão: {loadError}</p>}<Auth /></>
  if (!user || user.id !== session.user.id || loadError) return <main className="auth-page"><div className="auth-card">
    {loadError ? <><h1>Não foi possível carregar a conta.</h1><p role="alert">{loadError}</p><button className="primary" onClick={() => { setLoadError(''); setLoading(true); setRetry((value) => value + 1) }}>Tentar novamente</button><button className="secondary" onClick={logout}>Sair</button></> : <p>{loading ? 'Tentando novamente...' : 'Carregando dados...'}</p>}
  </div></main>
  return <Workspace key={user.id} user={user} setUser={setUser} onLogout={logout} />
}

function Workspace({ user, setUser, onLogout }) {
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
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const refreshMinimum = () => setMinimumAppointment(minimumAppointmentDateTime())
    const timer = window.setInterval(refreshMinimum, 1000)
    window.addEventListener('focus', refreshMinimum)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', refreshMinimum)
    }
  }, [])

  const clients = user.clientes
  const services = user.servicos
  const appointments = [...user.agendamentos].sort((a, b) => a.data_hora.localeCompare(b.data_hora))

  async function saveRecord(table, record, success) {
    setBusy(true)
    try {
      const saved = await database.save(table, user.negocio.id, record, editing)
      setUser((previous) => ({
        ...previous,
        [table]: editing ? previous[table].map((item) => item.id === editing ? saved : item) : [...previous[table], saved],
      }))
      setMessage({ text: success, error: false })
      return true
    } catch (error) {
      setMessage({ text: `Não foi possível salvar: ${error.message}`, error: true })
      return false
    } finally {
      setBusy(false)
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

  async function submitClient(event) {
    event.preventDefault()
    if (!client.nome.trim()) return setMessage({ text: 'Informe o nome do cliente.', error: true })
    if (client.telefone && !PHONE_PATTERN.test(client.telefone)) {
      setPhoneTouched(true)
      return
    }
    const record = { nome: client.nome.trim(), telefone: client.telefone.trim() || null, email: client.email.trim() || null }
    if (await saveRecord('clientes', record, editing ? 'Cliente atualizado.' : 'Cliente cadastrado.')) {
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

  async function submitService(event) {
    event.preventDefault()
    const duration = Number(service.duracao_minutos)
    const price = Number(service.preco)
    if (!service.nome.trim() || !Number.isInteger(duration) || duration <= 0 || service.preco === '' || !Number.isFinite(price) || price < 0) {
      return setMessage({ text: 'Informe um nome, duração válida e preço não negativo.', error: true })
    }
    const record = { nome: service.nome.trim(), duracao_minutos: duration, preco: price }
    if (await saveRecord('servicos', record, editing ? 'Serviço atualizado.' : 'Serviço cadastrado.')) {
      setService(emptyService); setEditing(null)
    }
  }

  async function submitAppointment(event) {
    event.preventDefault()
    if (!clients.some((item) => item.id === appointment.cliente_id) || !services.some((item) => item.id === appointment.servico_id) || !appointment.data_hora || Number.isNaN(new Date(appointment.data_hora).getTime())) {
      return setMessage({ text: 'Selecione um cliente, um serviço e uma data e hora válidas.', error: true })
    }
    if (!isAppointmentInFuture(appointment.data_hora)) {
      return setMessage({ text: 'Selecione uma data e hora a partir do momento atual.', error: true })
    }
    const record = { ...appointment, data_hora: new Date(appointment.data_hora).toISOString() }
    if (!editing) record.status = 'agendado'
    if (await saveRecord('agendamentos', record, editing ? 'Agendamento atualizado.' : 'Agendamento criado.')) {
      setAppointment(emptyAppointment); setEditing(null)
    }
  }

  async function remove(kind, record) {
    const related = kind === 'clientes' ? user.agendamentos.filter((item) => item.cliente_id === record.id).length : kind === 'servicos' ? user.agendamentos.filter((item) => item.servico_id === record.id).length : 0
    const label = kind === 'clientes' ? `o cliente "${record.nome}"` : kind === 'servicos' ? `o serviço "${record.nome}"` : 'este agendamento'
    const warning = related ? ` ${related} agendamento(s) vinculado(s) também serão excluídos.` : ''
    if (!window.confirm(`Excluir ${label}?${warning}`)) return
    setBusy(true)
    let relatedRemoved = false
    try {
      if (kind !== 'agendamentos') {
        await database.removeRelated(kind, user.negocio.id, record.id)
        relatedRemoved = true
      }
      await database.remove(kind, user.negocio.id, record.id)
      setUser((previous) => ({
        ...previous,
        [kind]: previous[kind].filter((item) => item.id !== record.id),
        ...(kind === 'clientes' ? { agendamentos: previous.agendamentos.filter((item) => item.cliente_id !== record.id) } : {}),
        ...(kind === 'servicos' ? { agendamentos: previous.agendamentos.filter((item) => item.servico_id !== record.id) } : {}),
      }))
      setMessage({ text: 'Registro excluído.', error: false })
      if (editing === record.id) {
        setEditing(null); setClient(emptyClient); setService(emptyService); setAppointment(emptyAppointment)
      }
    } catch (error) {
      if (relatedRemoved) {
        setUser((previous) => ({
          ...previous,
          agendamentos: previous.agendamentos.filter((item) => kind === 'clientes' ? item.cliente_id !== record.id : item.servico_id !== record.id),
        }))
      }
      setMessage({ text: `Não foi possível excluir o registro: ${error.message}${relatedRemoved ? ' Os agendamentos vinculados já foram excluídos.' : ''}`, error: true })
    } finally {
      setBusy(false)
    }
  }

  function editAppointment(item) {
    switchTab('agendamentos')
    setAppointment({ cliente_id: item.cliente_id, servico_id: item.servico_id, data_hora: toLocalDateTime(item.data_hora) })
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
        <button disabled={busy} className={tab === 'agendamentos' ? 'active' : ''} onClick={() => { switchTab('agendamentos'); if (menuOpen) menuButton.current?.focus() }}>Novo Agendamento</button>
        <button disabled={busy} className={tab === 'clientes' ? 'active' : ''} onClick={() => { switchTab('clientes'); if (menuOpen) menuButton.current?.focus() }}>Cadastro de Clientes</button>
        <button disabled={busy} className={tab === 'servicos' ? 'active' : ''} onClick={() => { switchTab('servicos'); if (menuOpen) menuButton.current?.focus() }}>Cadastro de Serviços</button>
        <span className="mobile-email">{user.email}</span>
      </nav>
      <div className="account"><span title={user.email}>{user.email}</span><button className="logout" disabled={busy} onClick={onLogout}><Icon name="logout" size={17} /> Sair</button></div>
      <button ref={menuButton} className="menu-toggle" type="button" aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'} aria-expanded={menuOpen} aria-controls="main-navigation" onClick={() => setMenuOpen(!menuOpen)}><Icon name={menuOpen ? 'close' : 'list'} size={22} /></button>
    </div></header>
    <main className="workspace">
      <div className="workspace-heading"><div><p className="eyebrow">SUA AGENDA, MAIS SIMPLES</p><h1>Olá, {user.negocio.nome} <span>✦</span></h1><p>Organize seus atendimentos em um só lugar.</p></div><div className="local-badge"><span /> Dados no Supabase</div></div>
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
              <button className="primary" disabled={busy || !clients.length || !services.length}>{editing ? 'Salvar alterações' : 'Agendar'}</button>
              {editing && <button type="button" className="secondary" disabled={busy} onClick={() => { setEditing(null); setAppointment(emptyAppointment) }}>Cancelar edição</button>}
            </form>}
            {tab === 'clientes' && <form className="form" onSubmit={submitClient}>
              <button type="button" className="secondary directory-toggle" onClick={() => setShowDirectory(!showDirectory)}>{showDirectory ? 'Ocultar clientes' : 'Localizar clientes'} <span>{clients.length}</span></button>
              <div className="name-field"><label>Nome do cliente<input value={client.nome} onChange={(e) => setClient({ ...client, nome: e.target.value })} maxLength={NAME_MAX_LENGTH} placeholder="Máximo de 40 caracteres" aria-describedby="client-name-limit" required /></label><span id="client-name-limit" className="error name-limit" role="status">{client.nome.length >= NAME_MAX_LENGTH ? 'Limite de 40 caracteres atingido.' : ''}</span></div>
              <div className="name-field"><label>Telefone <span className="label-detail">(opcional)</span><input type="tel" inputMode="numeric" autoComplete="tel-national" value={client.telefone} onChange={changePhone} onKeyDown={phoneKeyDown} onBlur={() => setPhoneTouched(true)} placeholder="(XX) XXXXX-XXXX" aria-describedby="client-phone-error" aria-invalid={phoneTouched && !!client.telefone && !PHONE_PATTERN.test(client.telefone)} /></label><span id="client-phone-error" className="error name-limit" role="status">{phoneTouched && client.telefone && !PHONE_PATTERN.test(client.telefone) ? 'Informe um telefone com DDD e 11 dígitos: (XX) XXXXX-XXXX.' : ''}</span></div>
              <label>E-mail <span className="label-detail">(opcional)</span><input type="email" value={client.email} onChange={(e) => setClient({ ...client, email: e.target.value })} placeholder="cliente@email.com" /></label>
              <button className="primary" disabled={busy}>{editing ? 'Salvar alterações' : 'Cadastrar cliente'}</button>
              {editing && <button type="button" className="secondary" disabled={busy} onClick={() => { setEditing(null); setClient(emptyClient); setPhoneTouched(false) }}>Cancelar edição</button>}
            </form>}
            {tab === 'servicos' && <form className="form" onSubmit={submitService}>
              <button type="button" className="secondary directory-toggle" onClick={() => setShowDirectory(!showDirectory)}>{showDirectory ? 'Ocultar serviços' : 'Localizar serviços'} <span>{services.length}</span></button>
              <div className="name-field"><label>Nome do serviço<input value={service.nome} onChange={(e) => setService({ ...service, nome: e.target.value })} maxLength={NAME_MAX_LENGTH} placeholder="Máximo de 40 caracteres" aria-describedby="service-name-limit" required /></label><span id="service-name-limit" className="error name-limit" role="status">{service.nome.length >= NAME_MAX_LENGTH ? 'Limite de 40 caracteres atingido.' : ''}</span></div>
              <label>Duração (minutos)<input type="number" min="1" step="1" value={service.duracao_minutos} onChange={(e) => setService({ ...service, duracao_minutos: e.target.value })} placeholder="Ex.: 60" required /></label>
              <label>Preço (R$)<input type="number" min="0" step="0.01" value={service.preco} onChange={(e) => setService({ ...service, preco: e.target.value })} placeholder="Ex.: 150,00" required /></label>
              <button className="primary" disabled={busy}>{editing ? 'Salvar alterações' : 'Cadastrar serviço'}</button>
              {editing && <button type="button" className="secondary" disabled={busy} onClick={() => { setEditing(null); setService(emptyService) }}>Cancelar edição</button>}
            </form>}
            {tab !== 'agendamentos' && showDirectory && <div className="directory">
              <label className="search-label">Buscar por nome<input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Digite para buscar" /></label>
              {!filtered.length && <p className="muted">Nenhum registro encontrado.</p>}
              {filtered.map((item) => <div className="directory-item" key={item.id}><div><strong>{item.nome}</strong><small>{tab === 'clientes' ? (item.telefone || item.email || 'Sem contato informado') : `${item.duracao_minutos} min · ${Number(item.preco).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}`}</small></div><div className="actions"><button type="button" className="icon-button" disabled={busy} aria-label={`Editar ${item.nome}`} onClick={() => { setEditing(item.id); if (tab === 'clientes') { setPhoneTouched(false); setClient({ nome: item.nome, telefone: /^\d{11}$/.test(item.telefone) ? formatPhone(item.telefone) : item.telefone || '', email: item.email || '' }) } else { setService(item) }; window.scrollTo({ top: 0, behavior: 'smooth' }) }}><Icon name="edit" size={17} /></button><button type="button" className="icon-button" disabled={busy} aria-label={`Excluir ${item.nome}`} onClick={() => remove(tab, item)}><Icon name="trash" size={17} /></button></div></div>)}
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
              return <article className="appointment" key={item.id}><div className="appointment-info"><strong>{clientName}</strong><span>{serviceName}</span></div><time dateTime={item.data_hora}>{new Date(item.data_hora).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</time><div className="actions"><button className="icon-button" disabled={busy} aria-label={`Editar agendamento de ${clientName}`} onClick={() => editAppointment(item)}><Icon name="edit" size={18} /></button><button className="icon-button" disabled={busy} aria-label={`Excluir agendamento de ${clientName}`} onClick={() => remove('agendamentos', item)}><Icon name="trash" size={18} /></button></div></article>
            })}
          </div>
        </section>
      </div>
      <footer><span className="footer-brand">Anote<span>Bem</span></span> <b>·</b> &copy;2026 - Mais tempo para o que importa.</footer>
    </main>
  </div>
}

export default App
