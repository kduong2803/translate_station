import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import OpenAI from 'openai';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
dotenv.config({ path: '.env.local' });

const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 1 * 1024 * 1024 },
});
const port = Number(process.env.API_PORT ?? 8787);
const model = process.env.OPENAI_MODEL || 'gpt-4.1-mini';
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const pageChars = 1800;
const chunkChars = 6000;

app.use(cors({ origin: ['http://127.0.0.1:5173', 'http://127.0.0.1:5174'] }));

function normalizeText(text) {
  return text.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

function splitByChars(text, size) {
  const normalized = normalizeText(text);
  const chunks = [];

  for (let index = 0; index < normalized.length; index += size) {
    chunks.push(normalized.slice(index, index + size));
  }

  return chunks.length > 0 ? chunks : [''];
}

function readUploadedText(req) {
  if (!req.file) {
    throw new Error('Missing .txt file');
  }

  if (!req.file.originalname.toLowerCase().endsWith('.txt')) {
    throw new Error('Only .txt files are supported in this local demo');
  }

  return req.file.buffer.toString('utf8');
}

async function translateText(text, mode) {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY is missing in .env.local');
  }

  const response = await client.chat.completions.create({
    model,
    temperature: 0.2,
    messages: [
      {
        role: 'system',
        content: 'You are a professional English-to-Vietnamese translator. Translate accurately into natural Vietnamese. Preserve headings, paragraph breaks, bullet lists, numbers, citations, URLs, equations, and code. Output only the Vietnamese translation.',
      },
      {
        role: 'user',
        content: `Translate this ${mode === 'preview' ? 'preview page' : 'document chunk'} from English to Vietnamese:\n\n${text}`,
      },
    ],
  });

  return response.choices[0]?.message?.content ?? '';
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, model, hasKey: Boolean(process.env.OPENAI_API_KEY) });
});

app.post('/api/preview-file', upload.single('file'), async (req, res) => {
  try {
    const text = readUploadedText(req);
    const pages = splitByChars(text, pageChars);
    const requestedPage = Number(req.body?.page ?? 1);
    const page = Math.min(Math.max(requestedPage, 1), pages.length);
    const source = pages[page - 1];
    const translation = await translateText(source, 'preview');

    res.json({
      fileName: req.file.originalname,
      page,
      totalPages: pages.length,
      source,
      translation,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Preview failed';
    res.status(400).json({ error: message });
  }
});

app.post('/api/translate-file', upload.single('file'), async (req, res) => {
  try {
    const text = readUploadedText(req);
    const chunks = splitByChars(text, chunkChars);
    const translatedChunks = [];

    for (const chunk of chunks) {
      translatedChunks.push(await translateText(chunk, 'full'));
    }

    const output = translatedChunks.join('\n\n');
    const outputName = req.file.originalname.replace(/\.txt$/i, '') + '.vi.txt';

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(outputName)}"`);
    res.send(output);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Translate failed';
    res.status(400).json({ error: message });
  }
});

app.listen(port, '127.0.0.1', () => {
  console.log(`Trạm Dịch local API running at http://127.0.0.1:${port}`);
});
