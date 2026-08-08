const express = require('express');
const { getPaymentConfig } = require('../controllers/paymentController');

const router = express.Router();

router.get('/config', getPaymentConfig);

module.exports = router;
