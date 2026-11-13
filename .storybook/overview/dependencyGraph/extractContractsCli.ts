import { buildApiContractsPayload } from './apiContractsExtractor';

async function main(): Promise<void> {
  const payload = await buildApiContractsPayload(process.cwd());
  process.stdout.write(JSON.stringify(payload));
}

void main();
