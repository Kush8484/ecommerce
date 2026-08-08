const pool = require('../db');
const { validatePaymentMethod } = require('../services/demoPayment');

const createOrder = async (req, res) => {
    const { items, subtotal, shippingCost, tax, discount, total, shippingAddress, paymentMethod } = req.body;
    if (!items || items.length === 0) return res.status(400).json({ message: 'No order items' });

    let verifiedPayment;
    try {
        verifiedPayment = validatePaymentMethod(paymentMethod);
    } catch (error) {
        return res.status(error.statusCode || 400).json({ message: error.message });
    }

    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const orderNumber = 'ORD-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substring(2, 6).toUpperCase();

        const [orderResult] = await connection.query(
            `INSERT INTO Orders (
                user_id, order_number, subtotal, shipping_cost, tax, discount, total,
                shipping_first_name, shipping_last_name, shipping_email, shipping_phone,
                shipping_address, shipping_city, shipping_state, shipping_postal_code, shipping_country, shipping_method,
                payment_method, payment_card_last4, payment_card_type, payment_status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                req.user ? req.user.id : null, orderNumber, subtotal, shippingCost, tax || 0, discount || 0, total,
                shippingAddress.firstName, shippingAddress.lastName, shippingAddress.email, shippingAddress.phone,
                shippingAddress.shippingAddressLine, shippingAddress.shippingCity, shippingAddress.shippingState,
                shippingAddress.shippingPostalCode, shippingAddress.shippingCountry, shippingAddress.shippingMethod || 'Standard',
                verifiedPayment.method, verifiedPayment.cardLast4, verifiedPayment.cardType,
                verifiedPayment.paymentStatus
            ]
        );

        const orderId = orderResult.insertId;
        for (const item of items) {
            await connection.query(
                'INSERT INTO OrderItems (order_id, product_id, product_name, product_image, price, quantity) VALUES (?, ?, ?, ?, ?, ?)',
                [orderId, item.id, item.name, item.image_url, item.price, item.qty || 1]
            );
            await connection.query(
                'UPDATE Products SET stock_quantity = stock_quantity - ? WHERE id = ? AND stock_quantity >= ?',
                [item.qty || 1, item.id, item.qty || 1]
            );
        }

        await connection.commit();
        res.status(201).json({
            orderId,
            orderNumber,
            status: 'placed',
            paymentStatus: verifiedPayment.paymentStatus,
            total,
            message: 'Order placed successfully'
        });
    } catch (error) {
        await connection.rollback();
        console.error(error);
        res.status(500).json({ message: 'Server Error creating order' });
    } finally {
        connection.release();
    }
};

const getMyOrders = async (req, res) => {
    try {
        const [orders] = await pool.query('SELECT * FROM Orders WHERE user_id = ? ORDER BY created_at DESC', [req.user.id]);
        for (let order of orders) {
            const [items] = await pool.query('SELECT * FROM OrderItems WHERE order_id = ?', [order.id]);
            order.items = items;
        }
        res.json(orders);
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

const getOrderById = async (req, res) => {
    try {
        const [orders] = await pool.query('SELECT * FROM Orders WHERE id = ?', [req.params.id]);
        if (orders.length === 0) return res.status(404).json({ message: 'Order not found' });
        const order = orders[0];
        if (req.user.role !== 'admin' && order.user_id !== req.user.id) return res.status(403).json({ message: 'Not authorized' });
        const [items] = await pool.query('SELECT * FROM OrderItems WHERE order_id = ?', [order.id]);
        order.items = items;
        res.json(order);
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

const getOrders = async (req, res) => {
    try {
        const { status, page = 1, limit = 20 } = req.query;
        let query = 'SELECT o.*, u.name as user_name FROM Orders o LEFT JOIN Users u ON o.user_id = u.id';
        let params = [];
        if (status) { query += ' WHERE o.status = ?'; params.push(status); }
        query += ' ORDER BY o.created_at DESC LIMIT ? OFFSET ?';
        params.push(parseInt(limit), (parseInt(page) - 1) * parseInt(limit));
        const [orders] = await pool.query(query, params);
        for (let order of orders) {
            const [items] = await pool.query('SELECT * FROM OrderItems WHERE order_id = ?', [order.id]);
            order.items = items;
        }
        const [countResult] = await pool.query('SELECT COUNT(*) as total FROM Orders');
        res.json({ orders, total: countResult[0].total, page: parseInt(page) });
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

const updateOrderStatus = async (req, res) => {
    const { status } = req.body;
    const validStatuses = ['placed', 'processing', 'shipped', 'delivered', 'cancelled'];
    if (!validStatuses.includes(status)) return res.status(400).json({ message: 'Invalid status' });
    try {
        const [order] = await pool.query('SELECT * FROM Orders WHERE id = ?', [req.params.id]);
        if (order.length === 0) return res.status(404).json({ message: 'Order not found' });
        await pool.query('UPDATE Orders SET status = ? WHERE id = ?', [status, req.params.id]);
        if (status === 'cancelled') {
            const [items] = await pool.query('SELECT * FROM OrderItems WHERE order_id = ?', [req.params.id]);
            for (const item of items) {
                await pool.query('UPDATE Products SET stock_quantity = stock_quantity + ? WHERE id = ?', [item.quantity, item.product_id]);
            }
        }
        res.json({ message: `Order status updated to ${status}` });
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

const getDashboardStats = async (req, res) => {
    try {
        const [totalRevenue] = await pool.query("SELECT COALESCE(SUM(total), 0) as revenue FROM Orders WHERE status != 'cancelled'");
        const [totalOrders] = await pool.query('SELECT COUNT(*) as count FROM Orders');
        const [totalUsers] = await pool.query('SELECT COUNT(*) as count FROM Users');
        const [totalProducts] = await pool.query('SELECT COUNT(*) as count FROM Products');
        const [recentOrders] = await pool.query(
            'SELECT o.*, u.name as user_name FROM Orders o LEFT JOIN Users u ON o.user_id = u.id ORDER BY o.created_at DESC LIMIT 5'
        );
        const [ordersByStatus] = await pool.query('SELECT status, COUNT(*) as count FROM Orders GROUP BY status');
        const [monthlySales] = await pool.query(
            "SELECT DATE_FORMAT(created_at, '%Y-%m') as month, SUM(total) as revenue, COUNT(*) as orders FROM Orders WHERE status != 'cancelled' GROUP BY month ORDER BY month DESC LIMIT 12"
        );
        const [topProducts] = await pool.query(
            'SELECT oi.product_name, SUM(oi.quantity) as total_sold, SUM(oi.price * oi.quantity) as total_revenue FROM OrderItems oi GROUP BY oi.product_name ORDER BY total_sold DESC LIMIT 5'
        );
        res.json({ revenue: totalRevenue[0].revenue, totalOrders: totalOrders[0].count, totalUsers: totalUsers[0].count, totalProducts: totalProducts[0].count, recentOrders, ordersByStatus, monthlySales, topProducts });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = { createOrder, getMyOrders, getOrderById, getOrders, updateOrderStatus, getDashboardStats };
