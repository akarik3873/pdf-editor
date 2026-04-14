const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const documentsRouter = require('./routes/documents');
const annotationsRouter = require('./routes/annotations');

function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '2mb' }));
  if (process.env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'pdf-editor-server' });
  });

  app.use('/api/documents', documentsRouter);
  app.use('/api/annotations', annotationsRouter);

  // 404
  app.use((req, res) => {
    res.status(404).json({ error: `Not found: ${req.method} ${req.path}` });
  });

  return app;
}

module.exports = { createApp };
