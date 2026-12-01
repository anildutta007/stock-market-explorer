import { handleConstituents } from '../server/handlers.js';

export default async function handler(req, res) {
  return handleConstituents(req, res);
}
