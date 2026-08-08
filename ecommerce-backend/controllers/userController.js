const pool = require('../db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET || 'fallback_secret_key', { expiresIn: '30d' });
};

const registerUser = async (req, res) => {
    const { name, email, password } = req.body;
    try {
        const [userExists] = await pool.query('SELECT * FROM Users WHERE email = ?', [email]);
        if (userExists.length > 0) {
            return res.status(400).json({ message: 'User already exists' });
        }
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        const [result] = await pool.query(
            'INSERT INTO Users (name, email, password) VALUES (?, ?, ?)',
            [name, email, hashedPassword]
        );
        res.status(201).json({
            id: result.insertId, name, email, role: 'customer',
            token: generateToken(result.insertId)
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error during registration' });
    }
};

const loginUser = async (req, res) => {
    const { email, password } = req.body;
    try {
        const [users] = await pool.query('SELECT * FROM Users WHERE email = ?', [email]);
        if (users.length === 0) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }
        const user = users[0];
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }
        res.json({
            id: user.id, name: user.name, email: user.email, role: user.role,
            token: generateToken(user.id)
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error during login' });
    }
};

// NEW — Get logged-in user's profile
const getUserProfile = async (req, res) => {
    try {
        const [users] = await pool.query('SELECT id, name, email, role, created_at FROM Users WHERE id = ?', [req.user.id]);
        if (users.length === 0) return res.status(404).json({ message: 'User not found' });
        res.json(users[0]);
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

// NEW — Update logged-in user's profile
const updateUserProfile = async (req, res) => {
    const { name, email, password } = req.body;
    try {
        let query = 'UPDATE Users SET name = ?, email = ?';
        let params = [name || req.user.name, email || req.user.email];
        if (password) {
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(password, salt);
            query += ', password = ?';
            params.push(hashedPassword);
        }
        query += ' WHERE id = ?';
        params.push(req.user.id);
        await pool.query(query, params);
        const [updated] = await pool.query('SELECT id, name, email, role FROM Users WHERE id = ?', [req.user.id]);
        res.json({ ...updated[0], token: generateToken(req.user.id) });
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

// NEW — Admin: Get all users
const getUsers = async (req, res) => {
    try {
        const [users] = await pool.query('SELECT id, name, email, role, created_at FROM Users ORDER BY created_at DESC');
        res.json(users);
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

// NEW — Admin: Delete user
const deleteUser = async (req, res) => {
    try {
        const [user] = await pool.query('SELECT * FROM Users WHERE id = ?', [req.params.id]);
        if (user.length === 0) return res.status(404).json({ message: 'User not found' });
        await pool.query('DELETE FROM Users WHERE id = ?', [req.params.id]);
        res.json({ message: 'User removed' });
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

// NEW — Admin: Update user role
const updateUserRole = async (req, res) => {
    try {
        const { role } = req.body;
        await pool.query('UPDATE Users SET role = ? WHERE id = ?', [role, req.params.id]);
        res.json({ message: 'User role updated' });
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = { registerUser, loginUser, getUserProfile, updateUserProfile, getUsers, deleteUser, updateUserRole };