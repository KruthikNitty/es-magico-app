const router = require('express').Router();
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const Project = require('../models/Project');
const auth = require('../middleware/auth');
const audit = require('../services/auditService');

// Helper — sign invite token (expires 30 min)
const generateInviteToken = (projectId) => {
  return jwt.sign(
    { projectId, type: 'invite' },
    process.env.INVITE_SECRET,
    { expiresIn: '30m' }
  );
};

// POST /api/projects — create project
router.post('/', auth, async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ error: 'Project name required' });

    const project = await Project.create({
      name,
      description,
      owner: req.user.id,
      members: [req.user.id],
    });

    await audit.log(req.user.id, 'project_created', 'Project', project._id, { name });

    res.status(201).json(project);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/projects — all projects user is part of
router.get('/', auth, async (req, res) => {
  try {
    const projects = await Project.find({ members: req.user.id })
      .populate('owner', 'name email')
      .populate('members', 'name email');
    res.json(projects);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/projects/:id — single project
router.get('/:id', auth, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('owner', 'name email')
      .populate('members', 'name email');

    if (!project) return res.status(404).json({ error: 'Project not found' });

    const isMember = project.members.some(m => m._id.toString() === req.user.id);
    if (!isMember) return res.status(403).json({ error: 'Access denied' });

    res.json(project);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/projects/:id/invite — generate invite token
router.post('/:id/invite', auth, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found' });

    if (project.owner.toString() !== req.user.id)
      return res.status(403).json({ error: 'Only owner can generate invites' });

    const token = generateInviteToken(project._id);
    const expiry = new Date(Date.now() + 30 * 60 * 1000);

    project.inviteToken = token;
    project.inviteTokenExpiry = expiry;
    await project.save();

    await audit.log(req.user.id, 'invite_generated', 'Project', project._id, {});

    res.json({
      inviteToken: token,
      inviteLink: `${process.env.CLIENT_URL}/join?token=${token}`,
      expiresAt: expiry,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/projects/join — join via invite token
router.post('/join', auth, async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ error: 'Token required' });

    let payload;
    try {
      payload = jwt.verify(token, process.env.INVITE_SECRET);
    } catch {
      return res.status(400).json({ error: 'Invalid or expired invite token' });
    }

    if (payload.type !== 'invite')
      return res.status(400).json({ error: 'Invalid token type' });

    const project = await Project.findById(payload.projectId);
    if (!project) return res.status(404).json({ error: 'Project not found' });

    // Check token still matches (not superseded by a newer one)
    if (project.inviteToken !== token)
      return res.status(400).json({ error: 'Invite token has been revoked' });

    const alreadyMember = project.members
      .map(m => m.toString())
      .includes(req.user.id);

    if (!alreadyMember) {
      project.members.push(req.user.id);
      await project.save();
      await audit.log(req.user.id, 'member_joined', 'Project', project._id, {});
    }

    res.json({ message: 'Joined successfully', projectId: project._id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/projects/:id/webhook — set webhook URL
router.patch('/:id/webhook', auth, async (req, res) => {
  try {
    const { webhookUrl } = req.body;
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Not found' });

    if (project.owner.toString() !== req.user.id)
      return res.status(403).json({ error: 'Only owner can set webhook' });

    project.webhookUrl = webhookUrl;
    await project.save();
    res.json({ message: 'Webhook updated', webhookUrl });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;