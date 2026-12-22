import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import {
  clearOrderSnapshot,
  markPurchaseSent,
  readOrderSnapshot,
  saveOrderSnapshot,
  wasPurchaseSent,
  type OrderSnapshot,
} from './orderSnapshot';

const originalWindowDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'window');

function removeWindow() {
  Reflect.deleteProperty(globalThis, 'window');
}

function installLocalStorageStub() {
  const data = new Map<string, string>();

  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    writable: true,
    value: {
      localStorage: {
        getItem: (key: string) => data.get(key) ?? null,
        setItem: (key: string, value: string) => {
          data.set(key, value);
        },
        removeItem: (key: string) => {
          data.delete(key);
        },
      },
    },
  });
}

afterEach(() => {
  if (originalWindowDescriptor) {
    Object.defineProperty(globalThis, 'window', originalWindowDescriptor);
  } else {
    removeWindow();
  }
});

describe('orderSnapshot sin window', () => {
  test('lectura devuelve null y wasPurchaseSent devuelve false', () => {
    removeWindow();

    assert.equal(readOrderSnapshot(), null);
    assert.equal(wasPurchaseSent('x'), false);
  });

  test('las funciones de escritura no lanzan', () => {
    removeWindow();

    const snapshot: OrderSnapshot = {
      paymentId: 'pay-1',
      items: [],
      subtotal: 0,
      shipping: 0,
      total: 0,
      createdAt: 0,
    };

    assert.doesNotThrow(() => {
      saveOrderSnapshot(snapshot);
      clearOrderSnapshot();
      markPurchaseSent('x');
    });
  });
});

describe('orderSnapshot con localStorage en memoria', () => {
  test('guarda y lee el mismo snapshot', () => {
    installLocalStorageStub();

    const snapshot: OrderSnapshot = {
      paymentId: 'pay-123',
      items: [],
      subtotal: 100,
      shipping: 30,
      total: 130,
      createdAt: 1234567890,
    };

    saveOrderSnapshot(snapshot);
    assert.deepEqual(readOrderSnapshot(), snapshot);
  });

  test('clearOrderSnapshot elimina el snapshot', () => {
    installLocalStorageStub();

    saveOrderSnapshot({
      paymentId: 'pay-123',
      items: [],
      subtotal: 100,
      shipping: 30,
      total: 130,
      createdAt: 1234567890,
    });

    clearOrderSnapshot();
    assert.equal(readOrderSnapshot(), null);
  });

  test('markPurchaseSent registra IDs y conserva como máximo los últimos 20', () => {
    installLocalStorageStub();

    markPurchaseSent('a');
    markPurchaseSent('b');
    assert.equal(wasPurchaseSent('a'), true);
    assert.equal(wasPurchaseSent('b'), true);

    for (let i = 1; i <= 21; i += 1) {
      markPurchaseSent(`pay-${i}`);
    }

    assert.equal(wasPurchaseSent('pay-1'), false);
    assert.equal(wasPurchaseSent('pay-2'), true);
    assert.equal(wasPurchaseSent('pay-21'), true);
  });
});
