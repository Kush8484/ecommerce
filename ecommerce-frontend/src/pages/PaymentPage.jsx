import { useContext, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CartContext } from '../context/CartContext';
import api from '../api';
import {
    DEMO_CARD,
    formatDemoCardNumber,
    formatDemoExpiry,
    validateDemoCard
} from '../utils/demoCard';

const methods = {
    demo: 'Demo Card',
    cod: 'Cash on Delivery'
};

const PaymentPage = () => {
    const { shippingAddress, savePaymentMethod, cartItems, cartTotal } = useContext(CartContext);
    const navigate = useNavigate();

    const [paymentConfig, setPaymentConfig] = useState(null);
    const [configError, setConfigError] = useState('');
    const [selectedMethod, setSelectedMethod] = useState('');
    const [cardNumber, setCardNumber] = useState('');
    const [expiryDate, setExpiryDate] = useState('');
    const [cvc, setCvc] = useState('');
    const [errors, setErrors] = useState({});
    const [isProcessing, setIsProcessing] = useState(false);

    useEffect(() => {
        if (!shippingAddress?.shippingAddressLine) {
            navigate('/shipping');
            return;
        }

        let active = true;
        api.get('/api/payments/config')
            .then(({ data }) => {
                if (!active) return;
                setPaymentConfig(data);
                setSelectedMethod(data.demoCardEnabled ? methods.demo : methods.cod);
            })
            .catch(() => {
                if (!active) return;
                setConfigError('Could not load payment options. Check that the backend is running.');
            });

        return () => {
            active = false;
        };
    }, [shippingAddress, navigate]);

    const subtotal = cartTotal;
    const shippingCost = shippingAddress?.shippingCost || 5;
    const promoDiscount = shippingAddress?.promoDiscount || 0;
    const finalTotal = subtotal + shippingCost - promoDiscount;

    const fillDemoValues = () => {
        setCardNumber(DEMO_CARD.number);
        setExpiryDate(DEMO_CARD.expiry);
        setCvc(DEMO_CARD.cvc);
        setErrors({});
    };

    const validate = () => {
        const validationErrors = selectedMethod === methods.demo
            ? validateDemoCard({ cardNumber, expiryDate, cvc })
            : {};

        if (!selectedMethod) validationErrors.method = 'Select a payment method';
        setErrors(validationErrors);
        return Object.keys(validationErrors).length === 0;
    };

    const handleSubmit = (event) => {
        event.preventDefault();
        if (!validate()) return;

        setIsProcessing(true);

        // Intentionally save only the method. Raw card values never leave this page.
        const paymentData = { method: selectedMethod };
        savePaymentMethod(paymentData);

        navigate('/place-order', {
            state: {
                orderData: {
                    subtotal,
                    shippingCost,
                    promoDiscount,
                    finalTotal,
                    shippingAddress,
                    paymentMethod: paymentData,
                    cartItems
                }
            }
        });
    };

    return (
        <div className="max-w-7xl mx-auto px-4 py-6 sm:py-8">
            <div className="overflow-x-auto scrollbar-hide mb-8 sm:mb-10 pb-2">
                <div className="flex items-center justify-center min-w-[34rem] sm:min-w-0">
                    <div className="flex items-center space-x-3 md:space-x-6">
                        {[
                            { n: 1, label: 'Cart', done: true },
                            { n: 2, label: 'Checkout', done: true },
                            { n: 3, label: 'Payment', active: true },
                            { n: 4, label: 'Place Order' }
                        ].map((step, index) => (
                            <div key={step.n} className="flex items-center">
                                <div className="flex flex-col items-center">
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${step.done || step.active ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500'}`}>
                                        {step.n}
                                    </div>
                                    <span className={`text-xs mt-1 font-semibold whitespace-nowrap ${step.active ? 'text-gray-900 border-b-2 border-gray-900 pb-0.5' : step.done ? 'text-blue-600' : 'text-gray-400'}`}>
                                        {step.label}
                                    </span>
                                </div>
                                {index < 3 && <div className={`w-10 md:w-16 h-0.5 mx-1 ${step.done ? 'bg-blue-600' : 'bg-gray-200'}`} />}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
                <div className="lg:col-span-2 min-w-0">
                    <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900 mb-6">Payment Method</h1>
                    <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-6 shadow-sm">
                        {configError && (
                            <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                                {configError}
                            </div>
                        )}

                        {!paymentConfig && !configError ? (
                            <p className="text-sm text-gray-500">Loading payment options…</p>
                        ) : (
                            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                                {paymentConfig?.demoCardEnabled && (
                                    <>
                                        <label className={`flex items-start p-4 sm:p-5 border rounded-xl cursor-pointer transition ${selectedMethod === methods.demo ? 'border-blue-600 bg-blue-50' : 'border-gray-200 hover:border-blue-300'}`}>
                                            <input
                                                type="radio"
                                                name="paymentMethod"
                                                value={methods.demo}
                                                checked={selectedMethod === methods.demo}
                                                onChange={(event) => setSelectedMethod(event.target.value)}
                                                className="w-5 h-5 mt-1 text-blue-600"
                                            />
                                            <div className="ml-4 min-w-0">
                                                <span className="font-bold text-gray-900 text-lg">Demo Card</span>
                                                <span className="ml-2 inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">TESTING ONLY</span>
                                                <p className="text-sm text-gray-600 mt-1">Simulates an approved Visa payment. No money is charged.</p>
                                            </div>
                                        </label>

                                        {selectedMethod === methods.demo && (
                                            <div className="sm:ml-9 space-y-4 rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                                                <div role="note" className="text-sm text-amber-900">
                                                    <strong>Do not enter a real card.</strong> Only the fixed values below are accepted. The card number, expiry, and CVC are checked in your browser and are never sent or stored.
                                                </div>

                                                <button type="button" onClick={fillDemoValues} className="text-sm font-bold text-blue-700 hover:text-blue-800 hover:underline">
                                                    Fill demo values automatically
                                                </button>

                                                <div>
                                                    <label htmlFor="demo-card-number" className="block text-gray-700 font-semibold mb-2 text-sm">Demo card number *</label>
                                                    <input
                                                        id="demo-card-number"
                                                        type="text"
                                                        inputMode="numeric"
                                                        autoComplete="off"
                                                        value={cardNumber}
                                                        onChange={(event) => setCardNumber(formatDemoCardNumber(event.target.value))}
                                                        maxLength="19"
                                                        placeholder={DEMO_CARD.number}
                                                        aria-invalid={Boolean(errors.cardNumber)}
                                                        className={`w-full p-3 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 outline-none ${errors.cardNumber ? 'border-red-500' : 'border-gray-300'}`}
                                                    />
                                                    {errors.cardNumber && <p className="text-red-600 text-xs mt-1">{errors.cardNumber}</p>}
                                                </div>

                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                    <div>
                                                        <label htmlFor="demo-expiry" className="block text-gray-700 font-semibold mb-2 text-sm">Demo expiry *</label>
                                                        <input
                                                            id="demo-expiry"
                                                            type="text"
                                                            inputMode="numeric"
                                                            autoComplete="off"
                                                            value={expiryDate}
                                                            onChange={(event) => setExpiryDate(formatDemoExpiry(event.target.value))}
                                                            maxLength="5"
                                                            placeholder={DEMO_CARD.expiry}
                                                            aria-invalid={Boolean(errors.expiryDate)}
                                                            className={`w-full p-3 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 outline-none ${errors.expiryDate ? 'border-red-500' : 'border-gray-300'}`}
                                                        />
                                                        {errors.expiryDate && <p className="text-red-600 text-xs mt-1">{errors.expiryDate}</p>}
                                                    </div>
                                                    <div>
                                                        <label htmlFor="demo-cvc" className="block text-gray-700 font-semibold mb-2 text-sm">Demo security code *</label>
                                                        <input
                                                            id="demo-cvc"
                                                            type="text"
                                                            inputMode="numeric"
                                                            autoComplete="off"
                                                            value={cvc}
                                                            onChange={(event) => setCvc(event.target.value.replace(/\D/g, '').slice(0, 3))}
                                                            maxLength="3"
                                                            placeholder={DEMO_CARD.cvc}
                                                            aria-invalid={Boolean(errors.cvc)}
                                                            className={`w-full p-3 border rounded-xl text-sm focus:ring-2 focus:ring-blue-600 outline-none ${errors.cvc ? 'border-red-500' : 'border-gray-300'}`}
                                                        />
                                                        {errors.cvc && <p className="text-red-600 text-xs mt-1">{errors.cvc}</p>}
                                                    </div>
                                                </div>

                                                <div className="rounded-lg bg-white p-3 text-xs text-gray-700 border border-amber-200">
                                                    <strong>Test values:</strong> {DEMO_CARD.number} · Expiry {DEMO_CARD.expiry} · CVC {DEMO_CARD.cvc}
                                                </div>
                                            </div>
                                        )}
                                    </>
                                )}

                                {paymentConfig?.cashOnDeliveryEnabled && (
                                    <label className={`flex items-start p-4 sm:p-5 border rounded-xl cursor-pointer transition ${selectedMethod === methods.cod ? 'border-blue-600 bg-blue-50' : 'border-gray-200 hover:border-blue-300'}`}>
                                        <input
                                            type="radio"
                                            name="paymentMethod"
                                            value={methods.cod}
                                            checked={selectedMethod === methods.cod}
                                            onChange={(event) => setSelectedMethod(event.target.value)}
                                            className="w-5 h-5 mt-1 text-blue-600"
                                        />
                                        <div className="ml-4">
                                            <span className="font-bold text-gray-900 text-lg">Cash on Delivery</span>
                                            <p className="text-sm text-gray-600 mt-1">Payment remains pending until the order is delivered.</p>
                                        </div>
                                    </label>
                                )}

                                {errors.method && <p className="text-red-600 text-sm">{errors.method}</p>}

                                <Link to="/shipping" className="text-blue-600 hover:text-blue-700 text-sm font-semibold inline-block">← Back to shipping</Link>

                                <button
                                    type="submit"
                                    disabled={isProcessing || !selectedMethod}
                                    className={`w-full py-3.5 sm:py-4 rounded-xl font-extrabold text-base sm:text-lg transition shadow-md flex items-center justify-center gap-2 ${isProcessing || !selectedMethod ? 'bg-gray-400 cursor-not-allowed text-white' : 'bg-blue-600 hover:bg-blue-700 text-white'}`}
                                >
                                    {isProcessing ? 'Continuing…' : 'Continue to Place Order →'}
                                </button>
                            </form>
                        )}
                    </div>
                </div>

                <div className="lg:col-span-1 min-w-0">
                    <div className="bg-gray-50 rounded-xl border border-gray-200 lg:sticky lg:top-24 p-4 sm:p-6">
                        <h2 className="text-xl font-extrabold text-gray-900 mb-4">Order Summary</h2>
                        <div className="space-y-3 mb-4 max-h-52 overflow-y-auto">
                            {cartItems?.map((item) => (
                                <div key={item.id} className="flex gap-3 min-w-0">
                                    <div className="relative flex-shrink-0">
                                        <img src={item.image_url} alt={item.name} className="w-14 h-14 object-cover rounded-lg border" />
                                        <span className="absolute -top-1.5 -right-1.5 bg-gray-700 text-white text-xs font-bold w-5 h-5 flex items-center justify-center rounded-full">{item.qty || 1}</span>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h3 className="text-sm font-bold text-gray-800 truncate">{item.name}</h3>
                                        <p className="text-sm text-gray-500">€{Number(item.price).toFixed(2)}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="border-t pt-4 space-y-2 text-sm">
                            <div className="flex justify-between gap-4"><span className="text-gray-600">Subtotal</span><span className="font-semibold">€{subtotal.toFixed(2)}</span></div>
                            {promoDiscount > 0 && <div className="flex justify-between gap-4 text-green-600"><span>Discount</span><span>-€{promoDiscount.toFixed(2)}</span></div>}
                            <div className="flex justify-between gap-4"><span className="text-gray-600">Shipping</span><span>{shippingCost === 0 ? 'FREE' : `€${shippingCost.toFixed(2)}`}</span></div>
                        </div>
                        <div className="border-t pt-4 mt-3 flex justify-between gap-4">
                            <span className="text-lg font-extrabold">Total</span>
                            <span className="text-2xl font-extrabold">€{finalTotal.toFixed(2)}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PaymentPage;
