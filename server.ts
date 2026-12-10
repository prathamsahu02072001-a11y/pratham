import 'dotenv/config';
import express from 'express';
import multer from 'multer';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MAX_FILE_SIZE_BYTES, profileDataset } from './server/profiler.ts';
import { generateGeminiDatasetAnalysis } from './server/geminiAdvisor.ts';
import { getSampleDataset, listSampleDatasets } from './server/samples.ts';
import type { DatasetProfile } from './src/types/datamind.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '25mb' }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
  },
});

// Keep uploaded raw buffers in bounded server-side session map only for re-selecting Excel sheets
const MAX_CACHED_DATASETS = 10;
const recentBuffers = new Map<string, { buffer: Buffer; filename: string }>();

function cacheBuffer(id: string, filename: string, buffer: Buffer) {
  if (recentBuffers.size >= MAX_CACHED_DATASETS) {
    const oldestKey = recentBuffers.keys().next().value;
    if (oldestKey) recentBuffers.delete(oldestKey);
  }
  recentBuffers.set(id, { buffer, filename });
}

app.get('/api/health', (_req, res) => {
  const hasGeminiKey = Boolean(
    process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY',
  );
  res.json({
    status: 'ok',
    geminiConfigured: hasGeminiKey,
    maxFileSizeMb: MAX_FILE_SIZE_BYTES / (1024 * 1024),
  });
});

app.get('/api/samples', (_req, res) => {
  res.json({ samples: listSampleDatasets() });
});

app.post('/api/samples/:id/load', (req, res) => {
  try {
    const sample = getSampleDataset(req.params.id);
    if (!sample) {
      res.status(404).json({ error: 'Sample dataset not found.' });
      return;
    }
    const profile = profileDataset(sample.buffer, sample.filename);
    cacheBuffer(profile.id, sample.filename, sample.buffer);
    res.json({ profile });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load sample dataset.';
    res.status(400).json({ error: message });
  }
});

app.get('/api/samples/:id/download', (req, res) => {
  const sample = getSampleDataset(req.params.id);
  if (!sample) {
    res.status(404).json({ error: 'Sample dataset not found.' });
    return;
  }
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${sample.filename}"`);
  res.send(sample.buffer);
});

app.post('/api/datasets/profile', (req, res) => {
  upload.single('file')(req, res, (uploadErr) => {
    if (uploadErr) {
      if (uploadErr instanceof multer.MulterError && uploadErr.code === 'LIMIT_FILE_SIZE') {
        res.status(413).json({
          error: `File exceeds the maximum allowed size of ${MAX_FILE_SIZE_BYTES / (1024 * 1024)} MB.`,
        });
        return;
      }
      res.status(400).json({ error: uploadErr.message || 'File upload failed.' });
      return;
    }

    if (!req.file) {
      res.status(400).json({ error: 'No dataset file was provided.' });
      return;
    }

    try {
      const requestedSheet =
        typeof req.body?.sheetName === 'string' ? req.body.sheetName : undefined;
      const profile = profileDataset(
        req.file.buffer,
        req.file.originalname,
        requestedSheet,
      );
      cacheBuffer(profile.id, req.file.originalname, req.file.buffer);
      res.json({ profile });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to profile dataset.';
      res.status(400).json({ error: message });
    }
  });
});

app.post('/api/datasets/:id/switch-sheet', (req, res) => {
  const cached = recentBuffers.get(req.params.id);
  if (!cached) {
    res.status(404).json({
      error: 'Original workbook buffer is no longer in session memory. Please re-upload the Excel file to switch sheets.',
    });
    return;
  }
  const sheetName = typeof req.body?.sheetName === 'string' ? req.body.sheetName : undefined;
  if (!sheetName) {
    res.status(400).json({ error: 'sheetName is required.' });
    return;
  }
  try {
    const profile = profileDataset(cached.buffer, cached.filename, sheetName);
    cacheBuffer(profile.id, cached.filename, cached.buffer);
    res.json({ profile });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to switch Excel worksheet.';
    res.status(400).json({ error: message });
  }
});

app.post('/api/advisor/analyze', async (req, res) => {
  try {
    const body = req.body as {
      profile?: DatasetProfile;
      customQuestion?: string;
      selectedObjectiveFocus?: string;
    };

    if (!body?.profile || !body.profile.overview || !Array.isArray(body.profile.columns)) {
      res.status(400).json({
        error: 'A valid dataset profile is required before running AI analysis.',
      });
      return;
    }

    const customQuestion =
      typeof body.customQuestion === 'string' ? body.customQuestion.trim().slice(0, 500) : undefined;
    const selectedObjectiveFocus =
      typeof body.selectedObjectiveFocus === 'string'
        ? body.selectedObjectiveFocus.trim().slice(0, 200)
        : undefined;

    const analysis = await generateGeminiDatasetAnalysis(body.profile, {
      customQuestion,
      selectedObjectiveFocus,
    });

    res.json({ analysis });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'AI analysis failed.';
    const status = message.includes('429') || message.includes('rate limit')
      ? 429
      : message.includes('GEMINI_API_KEY') || message.includes('authentication')
        ? 401
        : 500;
    res.status(status).json({ error: message });
  }
});

app.use('/api', (err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const message = err instanceof Error ? err.message : 'Unexpected server error.';
  const status =
    typeof err === 'object' && err !== null && 'status' in err && typeof (err as { status?: unknown }).status === 'number'
      ? (err as { status: number }).status
      : 500;
  res.status(status).json({ error: message });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DataMind AI server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
