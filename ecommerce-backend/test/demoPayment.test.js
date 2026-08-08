const test = require('node:test');
const assert = require('node:assert/strict');
const {
    isDemoPaymentEnabled,
    validatePaymentMethod
} = require('../services/demoPayment');

const withEnvironment = (values, callback) => {
    const previous = {};

    for (const [key, value] of Object.entries(values)) {
        previous[key] = process.env[key];
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
    }

    try {
        callback();
    } finally {
        for (const [key, value] of Object.entries(previous)) {
            if (value === undefined) delete process.env[key];
            else process.env[key] = value;
        }
    }
};

test('demo card is available in development by default', () => {
    withEnvironment({ NODE_ENV: 'development', DEMO_PAYMENT_ENABLED: undefined }, () => {
        assert.equal(isDemoPaymentEnabled(), true);
    });
});

test('demo card is always disabled in production', () => {
    withEnvironment({ NODE_ENV: 'production', DEMO_PAYMENT_ENABLED: 'true' }, () => {
        assert.equal(isDemoPaymentEnabled(), false);
        assert.throws(
            () => validatePaymentMethod({ method: 'Demo Card' }),
            /disabled/
        );
    });
});

test('demo payment returns only server-generated non-sensitive metadata', () => {
    withEnvironment({ NODE_ENV: 'test', DEMO_PAYMENT_ENABLED: 'true' }, () => {
        assert.deepEqual(validatePaymentMethod({ method: 'Demo Card' }), {
            method: 'Demo Card',
            cardLast4: '4242',
            cardType: 'Visa (Demo)',
            paymentStatus: 'paid'
        });
    });
});

test('raw card details are rejected', () => {
    withEnvironment({ NODE_ENV: 'test', DEMO_PAYMENT_ENABLED: 'true' }, () => {
        assert.throws(
            () => validatePaymentMethod({ method: 'Demo Card', cardNumber: '4242424242424242' }),
            /Do not send card numbers/
        );
        assert.throws(
            () => validatePaymentMethod({ method: 'Demo Card', cvv: '123' }),
            /Do not send card numbers/
        );
    });
});

test('cash on delivery remains pending and unsupported methods fail', () => {
    assert.equal(
        validatePaymentMethod({ method: 'Cash on Delivery' }).paymentStatus,
        'pending'
    );
    assert.throws(
        () => validatePaymentMethod({ method: 'PayPal' }),
        /Unsupported payment method/
    );
});
