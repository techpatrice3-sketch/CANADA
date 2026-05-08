const express = require('express');
const router = express.Router();
const { CashTransaction } = require('../models');

// Get all transactions
router.get('/transactions', async (req, res) => {
  try {
    const transactions = await CashTransaction.findAll({
      order: [['date', 'DESC']]
    });
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add manual transaction
router.post('/transactions', async (req, res) => {
  try {
    const transaction = await CashTransaction.create(req.body);
    res.status(201).json(transaction);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
