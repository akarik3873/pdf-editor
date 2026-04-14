const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { getUserClient } = require('../supabase');

const router = express.Router();

// Update a single annotation
router.patch('/:id', requireAuth, async (req, res) => {
  try {
    const patch = {};
    for (const key of ['page', 'tool', 'color', 'data']) {
      if (req.body && req.body[key] !== undefined) patch[key] = req.body[key];
    }
    const sb = getUserClient(req.accessToken);
    const { data, error } = await sb
      .from('annotations')
      .update(patch)
      .eq('id', req.params.id)
      .select()
      .single();
    if (error) return res.status(400).json({ error: error.message });
    return res.json({ annotation: data });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Delete a single annotation
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const sb = getUserClient(req.accessToken);
    const { error } = await sb
      .from('annotations')
      .delete()
      .eq('id', req.params.id);
    if (error) return res.status(400).json({ error: error.message });
    return res.status(204).send();
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
