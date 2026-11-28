import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { isAppointmentInFuture, minimumAppointmentDateTime, toLocalDateTime } from './appointmentDate.js'

test('calcula o limite em horário local, arredondando para o próximo minuto quando necessário', () => {
  assert.equal(minimumAppointmentDateTime(new Date(2026, 10, 27, 16, 15, 0)), '2026-11-27T16:15')
  assert.equal(minimumAppointmentDateTime(new Date(2026, 10, 27, 16, 15, 1)), '2026-11-27T16:16')
  assert.equal(minimumAppointmentDateTime(new Date(2026, 11, 31, 23, 59, 59)), '2027-01-01T00:00')
})

test('reconstitui o horário local salvo como timestamp para edição', () => {
  const local = new Date(2026, 10, 27, 16, 15)
  assert.equal(toLocalDateTime(local.toISOString()), '2026-11-27T16:15')
})

test('rejeita horários passados e inválidos no momento da gravação', () => {
  const now = new Date(2026, 10, 27, 16, 15, 30)
  assert.equal(isAppointmentInFuture('2026-11-26T17:00', now), false)
  assert.equal(isAppointmentInFuture('2026-11-27T16:15', now), false)
  assert.equal(isAppointmentInFuture('2026-11-27T16:16', now), true)
  assert.equal(isAppointmentInFuture('2026-11-27T16:15:30', now), true)
  assert.equal(isAppointmentInFuture('', now), false)
})
