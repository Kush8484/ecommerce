export const DEMO_CARD = Object.freeze({
    number: '4242 4242 4242 4242',
    expiry: '12/34',
    cvc: '123'
});

export const formatDemoCardNumber = (value) => {
    const digits = value.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(.{4})/g, '$1 ').trim();
};

export const formatDemoExpiry = (value) => {
    const digits = value.replace(/\D/g, '').slice(0, 4);
    return digits.length > 2
        ? `${digits.slice(0, 2)}/${digits.slice(2)}`
        : digits;
};

export const validateDemoCard = ({ cardNumber, expiryDate, cvc }) => {
    const errors = {};

    if (cardNumber.replace(/\s/g, '') !== DEMO_CARD.number.replace(/\s/g, '')) {
        errors.cardNumber = 'Use the fixed demo card number shown below';
    }
    if (expiryDate !== DEMO_CARD.expiry) {
        errors.expiryDate = `Use the demo expiry ${DEMO_CARD.expiry}`;
    }
    if (cvc !== DEMO_CARD.cvc) {
        errors.cvc = `Use the demo security code ${DEMO_CARD.cvc}`;
    }

    return errors;
};
