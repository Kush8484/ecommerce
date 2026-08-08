const { isDemoPaymentEnabled } = require('../services/demoPayment');

const getPaymentConfig = (req, res) => {
    res.json({
        demoCardEnabled: isDemoPaymentEnabled(),
        cashOnDeliveryEnabled: true
    });
};

module.exports = { getPaymentConfig };
