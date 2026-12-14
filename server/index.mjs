import 'dotenv/config';
import { createApp } from './app.mjs';
import { providerCandidates } from './llm.mjs';

const port = Number(process.env.PORT) || 8787;
const app = createApp();
const server = app.listen(port, '0.0.0.0', () => {
  const primary = providerCandidates(process.env)[0];
  console.log(`企申 AI server listening on http://localhost:${port}`);
  console.log(`LLM primary provider: ${primary ? `${primary.id} (${primary.model})` : 'not configured'}`);
});

function shutdown(signal) {
  console.log(`Received ${signal}, closing server...`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 8000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
