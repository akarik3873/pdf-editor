const express = require('express');
const multer = require('multer');
const { requireAuth } = require('../middleware/auth');
const { getAdminClient, getUserClient } = require('../supabase');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB
});

const BUCKET = 'pdfs';

// List the current user's documents
router.get('/', requireAuth, async (req, res) => {
  try {
    const sb = getUserClient(req.accessToken);
    const { data, error } = await sb
      .from('documents')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) return res.status(400).json({ error: error.message });
    return res.json({ documents: data });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Upload a new PDF
router.post('/', requireAuth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const title = (req.body.title || req.file.originalname || 'Untitled.pdf').toString();
    const userId = req.user.id;

    // Build path: {user_id}/{uuid-ish}.pdf
    const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.pdf`;
    const storagePath = `${userId}/${filename}`;

    const admin = getAdminClient();

    const { error: upErr } = await admin.storage
      .from(BUCKET)
      .upload(storagePath, req.file.buffer, {
        contentType: req.file.mimetype || 'application/pdf',
        upsert: false,
      });
    if (upErr) return res.status(400).json({ error: upErr.message });

    const sb = getUserClient(req.accessToken);
    const { data, error } = await sb
      .from('documents')
      .insert({
        user_id: userId,
        title,
        storage_path: storagePath,
      })
      .select()
      .single();
    if (error) {
      // Best-effort cleanup of the orphaned object
      await admin.storage.from(BUCKET).remove([storagePath]);
      return res.status(400).json({ error: error.message });
    }

    return res.status(201).json({ document: data });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Get a single document + a signed URL for its PDF
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const sb = getUserClient(req.accessToken);
    const { data: doc, error } = await sb
      .from('documents')
      .select('*')
      .eq('id', req.params.id)
      .single();
    if (error) return res.status(404).json({ error: error.message });

    const admin = getAdminClient();
    const { data: signed, error: signErr } = await admin.storage
      .from(BUCKET)
      .createSignedUrl(doc.storage_path, 60 * 60); // 1 hour
    if (signErr) return res.status(400).json({ error: signErr.message });

    return res.json({ document: doc, url: signed.signedUrl });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Delete a document (row + file)
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const sb = getUserClient(req.accessToken);
    const { data: doc, error: getErr } = await sb
      .from('documents')
      .select('*')
      .eq('id', req.params.id)
      .single();
    if (getErr) return res.status(404).json({ error: getErr.message });

    const { error: delErr } = await sb
      .from('documents')
      .delete()
      .eq('id', req.params.id);
    if (delErr) return res.status(400).json({ error: delErr.message });

    const admin = getAdminClient();
    await admin.storage.from(BUCKET).remove([doc.storage_path]);

    return res.status(204).send();
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Annotations for a document ----------------------------------------------

router.get('/:id/annotations', requireAuth, async (req, res) => {
  try {
    const sb = getUserClient(req.accessToken);
    const { data, error } = await sb
      .from('annotations')
      .select('*')
      .eq('document_id', req.params.id)
      .order('created_at', { ascending: true });
    if (error) return res.status(400).json({ error: error.message });
    return res.json({ annotations: data });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/:id/annotations', requireAuth, async (req, res) => {
  try {
    const { page, tool, color, data: payload } = req.body || {};
    if (!page || !tool) {
      return res.status(400).json({ error: 'page and tool are required' });
    }
    const sb = getUserClient(req.accessToken);
    const { data, error } = await sb
      .from('annotations')
      .insert({
        document_id: req.params.id,
        user_id: req.user.id,
        page,
        tool,
        color: color || null,
        data: payload || {},
      })
      .select()
      .single();
    if (error) return res.status(400).json({ error: error.message });
    return res.status(201).json({ annotation: data });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
