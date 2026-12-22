import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { formatMoney, formatPrecio, parsePrecio, totalxcantidad } from './formatPrice';

describe('formatPrice', () => {
  test('parsePrecio extrae el número de un precio con formato', () => {
    assert.equal(parsePrecio('$1,234.56'), 1234.56);
  });

  test('parsePrecio devuelve 0 para cadenas vacías o no numéricas', () => {
    assert.equal(parsePrecio(''), 0);
    assert.equal(parsePrecio('n/a'), 0);
  });

  test('parsePrecio devuelve 0 para null y undefined', () => {
    assert.equal(parsePrecio(null), 0);
    assert.equal(parsePrecio(undefined), 0);
  });

  test('formatMoney formatea con dos decimales y separador de miles', () => {
    assert.equal(formatMoney(1234.56), '1,234.56');
    assert.equal(formatMoney(88.2), '88.20');
  });

  test('formatPrecio formatea un precio en texto', () => {
    assert.equal(formatPrecio('$1234.56'), '1,234.56');
  });

  test('totalxcantidad multiplica el precio por la cantidad', () => {
    assert.equal(totalxcantidad('$88.24', 3), '264.72');
  });
});
