const express = require('express');
const mongoose = require('mongoose');
const Project = require('../src/models/Project');
const Client = require('../src/models/Client');
const { authenticateToken, requireStaff, requireStaffOrClient } = require('../middleware/auth');
const router = express.Router();

// Get all projects (Admin, Staff, Client)
router.get('/', authenticateToken, async (req, res) => {
  try {
    let query = {};

    if (req.user.role === 'Client') {
      // Clients see only their projects
      query.client = req.user.id;
    } else if (req.user.role === 'Staff') {
      // Staff see only projects assigned to them
      query.assignedStaff = req.user.id;
    }
    // Admins see all projects (no filter)

    const projects = await Project.find(query).populate('client', 'name').populate('assignedStaff', 'username');
    res.json(projects);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get project by ID (Staff and Admin, or client's projects)
router.get('/:id', authenticateToken, requireStaffOrClient, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id).populate('client', 'name').populate('assignedStaff', 'username');
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Check if user is the assigned staff or admin, or if it's their client's project
    if (req.user.role === 'Client') {
      const client = await Client.findOne({ _id: project.client, assignedStaff: req.user.id });
      if (!client) {
        return res.status(403).json({ message: 'Access denied' });
      }
    }

    res.json(project);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create project (Staff and Admin)
router.post('/', authenticateToken, requireStaff, async (req, res) => {
  try {
    const { title, description, client, assignedStaff, status, priority, deadline, budget } = req.body;

    // Convert assignedStaff strings to ObjectIds
    let assignedStaffIds = [];
    if (assignedStaff && Array.isArray(assignedStaff)) {
      assignedStaffIds = assignedStaff.filter(id => id).map(id => new mongoose.Types.ObjectId(id));
    }

    const project = new Project({
      title,
      description,
      client,
      assignedStaff: assignedStaffIds,
      status,
      priority,
      deadline,
      budget,
    });

    await project.save();

    // Add project to client's projects array
    await Client.findByIdAndUpdate(client, { $push: { projects: project._id } });

    res.status(201).json({ message: 'Project created successfully', project });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Update project (Staff and Admin, or client's projects)
router.put('/:id', authenticateToken, requireStaffOrClient, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Check permissions
    if (req.user.role === 'Client') {
      const client = await Client.findOne({ _id: project.client, assignedStaff: req.user.id });
      if (!client) {
        return res.status(403).json({ message: 'Access denied' });
      }
    }

    const { title, description, status, priority, deadline, progress, budget, assignedStaff } = req.body;

    // Update fields
    if (title) project.title = title;
    if (description) project.description = description;
    if (status) project.status = status;
    if (priority) project.priority = priority;
    if (deadline) project.deadline = deadline;
    if (progress !== undefined) project.progress = progress;
    if (budget !== undefined) project.budget = budget;
    if (assignedStaff) project.assignedStaff = assignedStaff;
    project.updatedAt = Date.now();

    await project.save();

    res.json({ message: 'Project updated successfully', project });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete project (Staff and Admin)
router.delete('/:id', authenticateToken, requireStaff, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Remove project from client's projects array
    await Client.findByIdAndUpdate(project.client, { $pull: { projects: project._id } });

    await project.remove();

    res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
