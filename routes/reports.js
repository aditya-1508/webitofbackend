const express = require('express');
const User = require('../src/models/User');
const Lead = require('../src/models/Lead');
const Client = require('../src/models/Client');
const Project = require('../src/models/Project');
const { authenticateToken, requireStaff } = require('../middleware/auth');
const router = express.Router();

// Get overview stats (Staff and Admin)
router.get('/overview', authenticateToken, requireStaff, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalLeads = await Lead.countDocuments();
    const totalClients = await Client.countDocuments();
    const totalProjects = await Project.countDocuments();

    // Lead stages count
    const leadStages = await Lead.aggregate([
      { $group: { _id: '$stage', count: { $sum: 1 } } }
    ]);

    // Project statuses count
    const projectStatuses = await Project.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    // Recent leads (last 30 days)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const recentLeads = await Lead.countDocuments({ createdAt: { $gte: thirtyDaysAgo } });

    // Recent clients (last 30 days)
    const recentClients = await Client.countDocuments({ createdAt: { $gte: thirtyDaysAgo } });

    // Recent projects (last 30 days)
    const recentProjects = await Project.countDocuments({ createdAt: { $gte: thirtyDaysAgo } });

    res.json({
      totalUsers,
      totalLeads,
      totalClients,
      totalProjects,
      leadStages,
      projectStatuses,
      recentLeads,
      recentClients,
      recentProjects,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
