import { handleCacheClear } from '../server/handlers.js';

export default async function handler(req, res) {
  return handleCacheClear(req, res);
}
