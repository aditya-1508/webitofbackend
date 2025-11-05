const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../src/models/User');
const Client = require('../src/models/Client');
const { authenticateToken, requireAdmin, requireStaff } = require('../middleware/auth');
const router = express.Router();

// Get all users (Authenticated users, but filtered)
router.get('/', authenticateToken, async (req, res) => {
  try {
    let query = {};
    if (req.user.role !== 'Admin') {
      // Non-admins see only themselves
      query._id = req.user.id;
    }
    const users = await User.find(query).select('-password');
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get staff and admin users (Staff and Admin only)
router.get('/staff', authenticateToken, requireStaff, async (req, res) => {
  try {
    const users = await User.find({ role: { $in: ['Staff', 'Admin'] } }).select('-password');
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user by ID (Admin only)
router.get('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create user (Admin only)
router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { username, password, email, role = 'Client' } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ $or: [{ username }, { email }] });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = new User({
      username,
      password: hashedPassword,
      email,
      role,
    });

    await user.save();

    // If the role is 'Client', also create a corresponding Client record
    if (role === 'Client') {
      const client = new Client({
        name: username,
        email,
        phone: '', // Default empty, can be updated later
        company: '',
        address: '',
        assignedStaff: null,
      });
      await client.save();
    }

    res.status(201).json({ message: 'User created successfully', user: { id: user._id, username: user.username, email: user.email, role: user.role } });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Update user (Admin only)
router.put('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { username, email, role } = req.body;

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // If role is changing from Client to something else, remove the Client record
    if (user.role === 'Client' && role !== 'Client') {
      await Client.findOneAndDelete({ email: user.email });
    }

    // If role is changing to Client, create a Client record if it doesn't exist
    if (role === 'Client' && user.role !== 'Client') {
      const existingClient = await Client.findOne({ email: user.email });
      if (!existingClient) {
        const client = new Client({
          name: username || user.username,
          email: email || user.email,
          phone: '',
          company: '',
          address: '',
          assignedStaff: null,
        });
        await client.save();
      }
    }

    // Update fields
    if (username) user.username = username;
    if (email) user.email = email;
    if (role) user.role = role;

    await user.save();

    res.json({ message: 'User updated successfully', user: { id: user._id, username: user.username, email: user.email, role: user.role } });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete user (Admin only)
router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // If the user is a Client, also delete the corresponding Client record
    if (user.role === 'Client') {
      await Client.findOneAndDelete({ email: user.email });
    }

    await user.remove();

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
