const express = require('express');
const Client = require('../src/models/Client');
const { authenticateToken, requireStaff, requireStaffOrClient } = require('../middleware/auth');
const router = express.Router();

// Get all clients (Staff and Admin)
router.get('/', authenticateToken, requireStaff, async (req, res) => {
  try {
    const clients = await Client.find().populate('assignedStaff', 'username').populate('projects', 'title status');
    res.json(clients);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get client by ID (Staff and Admin, or own client)
router.get('/:id', authenticateToken, requireStaffOrClient, async (req, res) => {
  try {
    const client = await Client.findById(req.params.id).populate('assignedStaff', 'username').populate('projects', 'title status');
    if (!client) {
      return res.status(404).json({ message: 'Client not found' });
    }

    // Check if user is the assigned staff or admin, or if it's their own record (if role is Client)
    if (req.user.role === 'Client' && client._id.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(client);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create client (Staff and Admin)
router.post('/', authenticateToken, requireStaff, async (req, res) => {
  try {
    const { name, email, phone, company, address, assignedStaff } = req.body;

    const client = new Client({
      name,
      email,
      phone,
      company,
      address,
      assignedStaff,
    });

    await client.save();

    res.status(201).json({ message: 'Client created successfully', client });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Update client (Staff and Admin, or own client)
router.put('/:id', authenticateToken, requireStaffOrClient, async (req, res) => {
  try {
    const client = await Client.findById(req.params.id);
    if (!client) {
      return res.status(404).json({ message: 'Client not found' });
    }

    // Check permissions
    if (req.user.role === 'Client' && client._id.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { name, email, phone, company, address, assignedStaff } = req.body;

    // Update fields
    if (name) client.name = name;
    if (email) client.email = email;
    if (phone) client.phone = phone;
    if (company) client.company = company;
    if (address) client.address = address;
    if (assignedStaff) client.assignedStaff = assignedStaff;
    client.updatedAt = Date.now();

    await client.save();

    res.json({ message: 'Client updated successfully', client });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete client (Staff and Admin)
router.delete('/:id', authenticateToken, requireStaff, async (req, res) => {
  try {
    const client = await Client.findById(req.params.id);
    if (!client) {
      return res.status(404).json({ message: 'Client not found' });
    }

    await client.remove();

    res.json({ message: 'Client deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
