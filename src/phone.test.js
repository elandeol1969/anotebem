import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { formatPhone, PHONE_PATTERN } from './phone.js'

test('formata progressivamente e aceita somente 11 dígitos', () => {
  assert.equal(formatPhone(''), '')
  assert.equal(formatPhone('11'), '(11')
  assert.equal(formatPhone('11912345'), '(11) 91234-5')
  assert.equal(formatPhone('11a91234-56789'), '(11) 91234-5678')
})

test('valida o formato completo', () => {
  assert.equal(PHONE_PATTERN.test('(11) 91234-5678'), true)
  assert.equal(PHONE_PATTERN.test('(11) 91234-567'), false)
  assert.equal(PHONE_PATTERN.test('11912345678'), false)
})
