
const express = require('express');
const cors = require('cors');
require('dotenv').config();
const db = require('./db');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Test route
app.get('/', (req, res) => {
    res.send('Smart Finance Backend is running!');
});

// Start server
const PORT = 3000;

app.get('/test-db', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT 1 AS result');
        res.send('MySQL connected successfully!');
    } catch (error) {
        console.error(error);
        res.status(500).send('Database connection failed');
    }
});


const bcrypt = require('bcryptjs');

// Registration API
app.post('/api/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;

        // Validate input
        if (!name || !email || !password) {
            return res.status(400).json({
                message: 'All fields are required'
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: 'Password must contain at least 6 characters'
            });
        }

        const cleanEmail = email.trim().toLowerCase();

        // Check whether email already exists
        const [existingUser] = await db.query(
            'SELECT user_id FROM users WHERE email = ?',
            [cleanEmail]
        );

        if (existingUser.length > 0) {
            return res.status(409).json({
                message: 'Email already registered'
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Insert user into MySQL
        await db.query(
            'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
            [name.trim(), cleanEmail, hashedPassword]
        );

        res.status(201).json({
            message: 'Registration successful!'
        });

    } catch (error) {
        console.error('Registration error:', error);

        res.status(500).json({
            message: 'Server error during registration'
        });
    }
});


// Login API
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: 'Email and password are required'
            });
        }

        const cleanEmail = email.trim().toLowerCase();

        // Find user in database
        const [users] = await db.query(
            'SELECT * FROM users WHERE email = ?',
            [cleanEmail]
        );

        if (users.length === 0) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        const user = users[0];

        // Compare password with hashed password
        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        res.json({
            message: 'Login successful!',
            user: {
                user_id: user.user_id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {
        console.error('Login error:', error);

        res.status(500).json({
            message: 'Server error during login'
        });
    }
});


// ======================================
// PERSONAL TRANSACTION APIs
// ======================================

// 1. GET - Fetch user transactions
app.get('/api/transactions', async (req, res) => {
    try {
        const userId = req.query.user_id;

        if (!userId) {
            return res.status(400).json({
                message: 'User ID is required'
            });
        }

        const [rows] = await db.query(
            `SELECT transaction_id AS id,
                    type, amount, category,
                    description,
                    transaction_date AS date
             FROM transactions
             WHERE user_id = ?
             ORDER BY transaction_date DESC`,
            [userId]
        );

        // Convert database values to frontend format
        const transactions = rows.map(item => ({
            ...item,
            type: item.type === 'income' ? 'Income' : 'Expense'
        }));

        res.json(transactions);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Unable to fetch transactions'
        });
    }
});


// 2. POST - Add transaction
app.post('/api/transactions', async (req, res) => {
    try {
        const {
            user_id, type, amount,
            category, description, date
        } = req.body;

        if (!user_id || !type || !amount ||
            !category || !date || Number(amount) <= 0) {
            return res.status(400).json({
                message: 'Invalid transaction details'
            });
        }

        const dbType = type.toLowerCase();

        if (!['income', 'expense'].includes(dbType)) {
            return res.status(400).json({
                message: 'Invalid transaction type'
            });
        }

        const [result] = await db.query(
            `INSERT INTO transactions
             (user_id, type, amount, category,
              description, transaction_date)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [user_id, dbType, amount, category, description || '', date]
        );

        res.status(201).json({
            message: 'Transaction added successfully!',
            id: result.insertId
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Unable to add transaction'
        });
    }
});


// 3. PUT - Update transaction
app.put('/api/transactions/:id', async (req, res) => {
    try {
        const { user_id, type, amount, category, description, date } = req.body;
        const dbType = type?.toLowerCase();

        if (!user_id || !['income', 'expense'].includes(dbType) ||
            !Number.isFinite(Number(amount)) || Number(amount) <= 0 ||
            !category || !date) {
            return res.status(400).json({
                message: 'Invalid transaction details'
            });
        }

        const [result] = await db.query(
            `UPDATE transactions
             SET type = ?, amount = ?, category = ?,
                 description = ?, transaction_date = ?
             WHERE transaction_id = ? AND user_id = ?`,
            [
                dbType, amount, category,
                description || '', date,
                req.params.id, user_id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'Transaction not found'
            });
        }

        res.json({ message: 'Transaction updated successfully!' });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Unable to update transaction'
        });
    }
});


// 4. DELETE - Delete transaction
app.delete('/api/transactions/:id', async (req, res) => {
    try {
        const { user_id } = req.body;

        if (!user_id) {
            return res.status(400).json({
                message: 'User ID is required'
            });
        }

        const [result] = await db.query(
            `DELETE FROM transactions
             WHERE transaction_id = ? AND user_id = ?`,
            [req.params.id, user_id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'Transaction not found'
            });
        }

        res.json({ message: 'Transaction deleted successfully!' });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Unable to delete transaction'
        });
    }
});

// ==========================================
// BUSINESS FINANCE APIs
// ==========================================

// GET BUSINESS TRANSACTIONS
app.get('/api/business-transactions', async (req, res) => {
    try {
        const { user_id } = req.query;

        const [rows] = await db.query(
            `SELECT
                business_transaction_id AS id,
                type,
                amount,
                category,
                description,
                transaction_date AS date
             FROM business_transactions
             WHERE user_id = ?
             ORDER BY transaction_date DESC`,
            [user_id]
        );

        res.json(rows);

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Unable to load business transactions' });
    }
});


// ADD BUSINESS TRANSACTION
app.post('/api/business-transactions', async (req, res) => {
    try {
        const { user_id, type, amount, category, description, date } = req.body;

        if (!user_id || !type || !amount || !date) {
            return res.status(400).json({
                message: 'Please provide all required details'
            });
        }

        const [result] = await db.query(
            `INSERT INTO business_transactions
            (user_id, type, amount, category, description, transaction_date)
            VALUES (?, ?, ?, ?, ?, ?)`,
            [user_id, type, amount, category, description || '', date]
        );

        res.status(201).json({
            message: 'Business transaction added successfully!',
            id: result.insertId
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Unable to add business transaction' });
    }
});


// UPDATE BUSINESS TRANSACTION
app.put('/api/business-transactions/:id', async (req, res) => {
    try {
        const { user_id, type, amount, category, description, date } = req.body;
        const { id } = req.params;

        const [result] = await db.query(
            `UPDATE business_transactions
             SET type = ?, amount = ?, category = ?,
                 description = ?, transaction_date = ?
             WHERE business_transaction_id = ? AND user_id = ?`,
            [type, amount, category, description || '', date, id, user_id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'Business transaction not found'
            });
        }

        res.json({ message: 'Business transaction updated successfully!' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Unable to update business transaction' });
    }
});


// DELETE BUSINESS TRANSACTION
app.delete('/api/business-transactions/:id', async (req, res) => {
    try {
        const { user_id } = req.body;
        const { id } = req.params;

        const [result] = await db.query(
            `DELETE FROM business_transactions
             WHERE business_transaction_id = ? AND user_id = ?`,
            [id, user_id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'Business transaction not found'
            });
        }

        res.json({ message: 'Business transaction deleted successfully!' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Unable to delete business transaction' });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
