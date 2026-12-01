import { handleIndices } from '../server/handlers.js';

export default async function handler(req, res) {
  return handleIndices(req, res);
}
