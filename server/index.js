import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  handleHealth,
  handleIndices,
  handleConstituents,
  handleStockHistory,
  handleCacheClear
} from './handlers.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.use(cors());
app.use(express.json());

// API routes (supporting both flat query-param routes for serverless & RESTful paths)
app.get('/api/health', handleHealth);
app.get('/api/indices', handleIndices);
app.get('/api/constituents', (req, res) => handleConstituents(req, res));
app.get('/api/indices/:id/constituents', (req, res) => handleConstituents(req, res, req.params.id));
app.get('/api/stock-history', (req, res) => handleStockHistory(req, res));
app.get('/api/stocks/:symbol/history', (req, res) => handleStockHistory(req, res, req.params.symbol));
app.post('/api/cache-clear', handleCacheClear);
app.post('/api/cache/clear', handleCacheClear);

// Serve built frontend in production if dist/ exists
const distDir = path.resolve(__dirname, '../dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`UK Stock Market API server running at http://localhost:${PORT}`);
});
