export function recoveryRedirectUrl(currentUrl) {
  const url = new URL(currentUrl)
  url.search = ''
  url.searchParams.set('recuperar-senha', '1')
  url.hash = ''
  return url.toString()
}

export async function requestPasswordRecovery(auth, email, currentUrl) {
  const { error } = await auth.resetPasswordForEmail(email.trim().toLowerCase(), {
    redirectTo: recoveryRedirectUrl(currentUrl),
  })
  if (error) throw error
}

export async function updatePassword(auth, password, confirmation) {
  if (password.length < 6) throw new Error('A senha deve ter pelo menos 6 caracteres.')
  if (password !== confirmation) throw new Error('As senhas não coincidem.')
  const { error } = await auth.updateUser({ password })
  if (error) throw error
}
