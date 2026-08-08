const pool = require('../db');

const getProducts = async (req, res) => {
    try {
        const { keyword, category, minPrice, maxPrice, rating, sort, page = 1, limit = 12 } = req.query;
        let query = 'SELECT p.*, c.name as category_name FROM Products p LEFT JOIN Categories c ON p.category_id = c.id WHERE 1=1';
        let countQuery = 'SELECT COUNT(*) as total FROM Products p WHERE 1=1';
        let params = [];
        let countParams = [];

        if (keyword) {
            query += ' AND (p.name LIKE ? OR p.description LIKE ?)';
            countQuery += ' AND (p.name LIKE ? OR p.description LIKE ?)';
            const kw = `%${keyword}%`;
            params.push(kw, kw);
            countParams.push(kw, kw);
        }
        if (category) {
            query += ' AND p.category_id = ?';
            countQuery += ' AND p.category_id = ?';
            params.push(category);
            countParams.push(category);
        }
        if (minPrice) {
            query += ' AND p.price >= ?';
            countQuery += ' AND p.price >= ?';
            params.push(parseFloat(minPrice));
            countParams.push(parseFloat(minPrice));
        }
        if (maxPrice) {
            query += ' AND p.price <= ?';
            countQuery += ' AND p.price <= ?';
            params.push(parseFloat(maxPrice));
            countParams.push(parseFloat(maxPrice));
        }
        if (rating) {
            query += ' AND p.rating >= ?';
            countQuery += ' AND p.rating >= ?';
            params.push(parseFloat(rating));
            countParams.push(parseFloat(rating));
        }

        switch (sort) {
            case 'price_asc': query += ' ORDER BY p.price ASC'; break;
            case 'price_desc': query += ' ORDER BY p.price DESC'; break;
            case 'rating': query += ' ORDER BY p.rating DESC'; break;
            case 'newest': query += ' ORDER BY p.created_at DESC'; break;
            case 'name': query += ' ORDER BY p.name ASC'; break;
            default: query += ' ORDER BY p.created_at DESC';
        }

        const offset = (parseInt(page) - 1) * parseInt(limit);
        query += ' LIMIT ? OFFSET ?';
        params.push(parseInt(limit), offset);

        const [products] = await pool.query(query, params);
        const [countResult] = await pool.query(countQuery, countParams);
        const total = countResult[0].total;

        res.json({ products, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)), total });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

const getProductById = async (req, res) => {
    try {
        const [product] = await pool.query(
            'SELECT p.*, c.name as category_name FROM Products p LEFT JOIN Categories c ON p.category_id = c.id WHERE p.id = ?',
            [req.params.id]
        );
        if (product.length === 0) return res.status(404).json({ message: 'Product not found' });
        const [reviews] = await pool.query(
            'SELECT r.*, u.name as user_name FROM Reviews r JOIN Users u ON r.user_id = u.id WHERE r.product_id = ? ORDER BY r.created_at DESC',
            [req.params.id]
        );
        res.json({ ...product[0], reviews });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

const createProduct = async (req, res) => {
    const { name, description, price, stock_quantity, image_url, category_id } = req.body;
    try {
        const [result] = await pool.query(
            'INSERT INTO Products (name, description, price, stock_quantity, image_url, category_id) VALUES (?, ?, ?, ?, ?, ?)',
            [name, description, price, stock_quantity, image_url, category_id || null]
        );
        res.status(201).json({ message: 'Product created', productId: result.insertId });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// NEW — Admin: Update product
const updateProduct = async (req, res) => {
    const { name, description, price, stock_quantity, image_url, category_id } = req.body;
    try {
        const [existing] = await pool.query('SELECT * FROM Products WHERE id = ?', [req.params.id]);
        if (existing.length === 0) return res.status(404).json({ message: 'Product not found' });
        await pool.query(
            'UPDATE Products SET name = ?, description = ?, price = ?, stock_quantity = ?, image_url = ?, category_id = ? WHERE id = ?',
            [name || existing[0].name, description || existing[0].description, price || existing[0].price,
             stock_quantity ?? existing[0].stock_quantity, image_url || existing[0].image_url,
             category_id || existing[0].category_id, req.params.id]
        );
        res.json({ message: 'Product updated' });
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

// NEW — Admin: Delete product
const deleteProduct = async (req, res) => {
    try {
        const [product] = await pool.query('SELECT * FROM Products WHERE id = ?', [req.params.id]);
        if (product.length === 0) return res.status(404).json({ message: 'Product not found' });
        await pool.query('DELETE FROM Products WHERE id = ?', [req.params.id]);
        res.json({ message: 'Product removed' });
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

// NEW — User: Submit product review
const createProductReview = async (req, res) => {
    const { rating, comment } = req.body;
    try {
        const [existing] = await pool.query(
            'SELECT * FROM Reviews WHERE product_id = ? AND user_id = ?',
            [req.params.id, req.user.id]
        );
        if (existing.length > 0) return res.status(400).json({ message: 'You already reviewed this product' });
        await pool.query(
            'INSERT INTO Reviews (product_id, user_id, rating, comment) VALUES (?, ?, ?, ?)',
            [req.params.id, req.user.id, rating, comment]
        );
        const [reviews] = await pool.query(
            'SELECT AVG(rating) as avg_rating, COUNT(*) as count FROM Reviews WHERE product_id = ?',
            [req.params.id]
        );
        await pool.query('UPDATE Products SET rating = ?, num_reviews = ? WHERE id = ?',
            [reviews[0].avg_rating, reviews[0].count, req.params.id]
        );
        res.status(201).json({ message: 'Review added' });
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = { getProducts, getProductById, createProduct, updateProduct, deleteProduct, createProductReview };