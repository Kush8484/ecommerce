const DEMO_METHOD = 'Demo Card';
const COD_METHOD = 'Cash on Delivery';

const sensitiveFields = [
    'cardNumber',
    'card_name',
    'cardName',
    'cvv',
    'cvc',
    'expiry',
    'expiryDate'
];

class PaymentValidationError extends Error {
    constructor(message, statusCode = 400) {
        super(message);
        this.name = 'PaymentValidationError';
        this.statusCode = statusCode;
    }
}

const isDemoPaymentEnabled = () => (
    process.env.NODE_ENV !== 'production' &&
    process.env.DEMO_PAYMENT_ENABLED !== 'false'
);

const validatePaymentMethod = (paymentMethod) => {
    if (!paymentMethod || typeof paymentMethod !== 'object') {
        throw new PaymentValidationError('A payment method is required');
    }

    const containsSensitiveData = sensitiveFields.some((field) => (
        Object.prototype.hasOwnProperty.call(paymentMethod, field)
    ));

    if (containsSensitiveData) {
        throw new PaymentValidationError(
            'Do not send card numbers, expiry dates, or security codes to this demo server'
        );
    }

    if (paymentMethod.method === DEMO_METHOD) {
        if (!isDemoPaymentEnabled()) {
            throw new PaymentValidationError('Demo card payments are disabled', 403);
        }

        return {
            method: DEMO_METHOD,
            cardLast4: '4242',
            cardType: 'Visa (Demo)',
            paymentStatus: 'paid'
        };
    }

    if (paymentMethod.method === COD_METHOD) {
        return {
            method: COD_METHOD,
            cardLast4: null,
            cardType: null,
            paymentStatus: 'pending'
        };
    }

    throw new PaymentValidationError('Unsupported payment method');
};

module.exports = {
    COD_METHOD,
    DEMO_METHOD,
    PaymentValidationError,
    isDemoPaymentEnabled,
    validatePaymentMethod
};
