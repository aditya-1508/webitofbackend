const express = require('express');
const Lead = require('../src/models/Lead');
const Client = require('../src/models/Client');
const { authenticateToken, requireStaff, requireStaffOrClient } = require('../middleware/auth');
const router = express.Router();

// Get all leads (Staff and Admin)
router.get('/', authenticateToken, requireStaff, async (req, res) => {
  try {
    const leads = await Lead.find().populate('assignedStaff', 'username');
    res.json(leads);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get lead by ID (Staff and Admin)
router.get('/:id', authenticateToken, requireStaff, async (req, res) => {
  try {
    const lead = await Lead.findById(req.params.id).populate('assignedStaff', 'username');
    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }
    res.json(lead);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create lead (Staff and Admin)
router.post('/', authenticateToken, requireStaff, async (req, res) => {
  try {
    const { name, email, phone, stage, notes, assignedStaff } = req.body;

    const lead = new Lead({
      name,
      email,
      phone,
      stage,
      notes,
      assignedStaff,
    });

    await lead.save();

    res.status(201).json({ message: 'Lead created successfully', lead });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Update lead (Staff and Admin)
router.put('/:id', authenticateToken, requireStaff, async (req, res) => {
  try {
    const { name, email, phone, stage, notes, assignedStaff } = req.body;

    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }

    // Update fields
    if (name) lead.name = name;
    if (email) lead.email = email;
    if (phone) lead.phone = phone;
    if (stage) lead.stage = stage;
    if (notes) lead.notes = notes;
    if (assignedStaff) lead.assignedStaff = assignedStaff;
    lead.updatedAt = Date.now();

    await lead.save();

    res.json({ message: 'Lead updated successfully', lead });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete lead (Staff and Admin)
router.delete('/:id', authenticateToken, requireStaff, async (req, res) => {
  try {
    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }

    await lead.remove();

    res.json({ message: 'Lead deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Convert lead to client (Staff and Admin)
router.post('/:id/convert', authenticateToken, requireStaff, async (req, res) => {
  try {
    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }

    // Create client from lead
    const client = new Client({
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      assignedStaff: lead.assignedStaff,
      convertedFromLead: lead._id,
    });

    await client.save();

    // Update lead stage to 'Closed Won'
    lead.stage = 'Closed Won';
    lead.updatedAt = Date.now();
    await lead.save();

    res.json({ message: 'Lead converted to client successfully', client });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
