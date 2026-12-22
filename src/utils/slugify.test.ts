import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { slugify } from './slugify';

describe('slugify', () => {
  test('convierte pipe y diagonales en guiones y quita comillas', () => {
    assert.equal(slugify('Cempanel | 1/4"'), 'cempanel-1-4');
  });

  test('corta en la primera coma', () => {
    assert.equal(slugify('Cempánel, Tablaroca'), 'cempanel');
  });

  test('normaliza espacios, acentos y el símbolo #', () => {
    assert.equal(slugify('  Tornillo   #8 1/2"  '), 'tornillo-no8-1-2');
  });

  test('quita el símbolo de porcentaje y los acentos', () => {
    assert.equal(slugify('Pintura 100% acrílica'), 'pintura-100-acrilica');
  });

  test('convierte diagonales en guiones', () => {
    assert.equal(slugify('A/B'), 'a-b');
  });
});
