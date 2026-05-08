const express = require('express');
const router = express.Router();
const { User } = require('../models');

// Get all users (technicians, etc)
router.get('/', async (req, res) => {
  try {
    const users = await User.findAll({
      attributes: ['id', 'fullName', 'email', 'role']
    });
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create a new user / technician
router.post('/', async (req, res) => {
  try {
    const { username, password, email, fullName, role } = req.body;
    const user = await User.create({ username, password, email, fullName, role });
    res.status(201).json({ id: user.id, username: user.username, email: user.email, fullName: user.fullName, role: user.role });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
