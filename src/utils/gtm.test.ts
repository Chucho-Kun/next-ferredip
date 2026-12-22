import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { itemsValue, paymentTypeLabel, round2, taxFromSubtotal, toGA4Item, type GA4Item } from './gtm';

describe('gtm', () => {
  test('round2 redondea a dos decimales', () => {
    assert.equal(round2(1.005), 1.01);
  });

  test('taxFromSubtotal calcula el IVA de un subtotal con IVA incluido', () => {
    assert.equal(taxFromSubtotal(116), 16);
  });

  test('toGA4Item separa nombre y variante por el carácter pipe', () => {
    const item = toGA4Item({
      id: '1',
      descripcion: 'Llave | 5mm',
      precio: '$88.24',
      marca: 'Truper',
      categoria: 'Herramientas',
    });

    assert.deepEqual(item, {
      item_id: '1',
      item_name: 'Llave',
      item_variant: '5mm',
      item_brand: 'Truper',
      item_category: 'Herramientas',
      price: 88.24,
      quantity: 1,
    });
  });

  test('toGA4Item usa titulo directo cuando está presente', () => {
    const item = toGA4Item({
      id: '2',
      titulo: 'Martillo',
      descripcion: 'Mango de fibra',
      precio: '$120',
    });

    assert.equal(item.item_name, 'Martillo');
    assert.equal(item.item_variant, 'Mango de fibra');
    assert.equal(item.price, 120);
  });

  test('itemsValue suma price * quantity redondeado a dos decimales', () => {
    const items: GA4Item[] = [
      { item_id: '1', item_name: 'A', price: 10.1, quantity: 3 },
      { item_id: '2', item_name: 'B', price: 5.55, quantity: 2 },
    ];

    assert.equal(itemsValue(items), 41.4);
  });

  test('paymentTypeLabel traduce tipos conocidos y conserva los desconocidos', () => {
    assert.equal(paymentTypeLabel('creditCard'), 'Tarjeta de crédito');
    assert.equal(paymentTypeLabel('oxxo'), 'oxxo');
  });
});
