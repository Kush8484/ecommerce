const pool = require('../db');

const getCategories = async (req, res) => {
    try {
        const [categories] = await pool.query(
            'SELECT c.*, COUNT(p.id) as product_count FROM Categories c LEFT JOIN Products p ON c.id = p.category_id GROUP BY c.id ORDER BY c.name'
        );
        res.json(categories);
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

const createCategory = async (req, res) => {
    const { name, description, image_url } = req.body;
    try {
        const [result] = await pool.query(
            'INSERT INTO Categories (name, description, image_url) VALUES (?, ?, ?)',
            [name, description, image_url]
        );
        res.status(201).json({ message: 'Category created', categoryId: result.insertId });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') return res.status(400).json({ message: 'Category already exists' });
        res.status(500).json({ message: 'Server Error' });
    }
};

const updateCategory = async (req, res) => {
    const { name, description, image_url } = req.body;
    try {
        await pool.query('UPDATE Categories SET name = ?, description = ?, image_url = ? WHERE id = ?',
            [name, description, image_url, req.params.id]);
        res.json({ message: 'Category updated' });
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

const deleteCategory = async (req, res) => {
    try {
        await pool.query('DELETE FROM Categories WHERE id = ?', [req.params.id]);
        res.json({ message: 'Category removed' });
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = { getCategories, createCategory, updateCategory, deleteCategory };