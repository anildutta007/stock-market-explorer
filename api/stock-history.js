import { handleStockHistory } from '../server/handlers.js';

export default async function handler(req, res) {
  return handleStockHistory(req, res);
}
