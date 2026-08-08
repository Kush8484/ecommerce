import test from 'node:test';
import assert from 'node:assert/strict';
import {
    DEMO_CARD,
    formatDemoCardNumber,
    formatDemoExpiry,
    validateDemoCard
} from './demoCard.js';

test('formats only the first 16 card digits', () => {
    assert.equal(formatDemoCardNumber('4242-4242-4242-4242-99'), DEMO_CARD.number);
});

test('formats the demo expiry', () => {
    assert.equal(formatDemoExpiry('1234'), DEMO_CARD.expiry);
});

test('accepts the fixed demo values', () => {
    assert.deepEqual(validateDemoCard({
        cardNumber: DEMO_CARD.number,
        expiryDate: DEMO_CARD.expiry,
        cvc: DEMO_CARD.cvc
    }), {});
});

test('rejects other card-like values', () => {
    const errors = validateDemoCard({
        cardNumber: '5555 5555 5555 4444',
        expiryDate: '01/30',
        cvc: '999'
    });

    assert.deepEqual(Object.keys(errors).sort(), ['cardNumber', 'cvc', 'expiryDate']);
});
