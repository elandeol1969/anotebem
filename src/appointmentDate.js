export function minimumAppointmentDateTime(now = new Date()) {
  const date = new Date(Math.ceil(now.getTime() / 60000) * 60000)
  const pad = (value) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function isAppointmentInFuture(value, now = new Date()) {
  const time = new Date(value).getTime()
  return Number.isFinite(time) && time >= now.getTime()
}

export function toLocalDateTime(value) {
  const date = new Date(value)
  const pad = (part) => String(part).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}
