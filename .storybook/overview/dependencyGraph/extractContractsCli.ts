import { API_CONTRACTS_CONFIG } from '../apiContractsConfig';
import { buildApiContractsPayload } from './apiContractsExtractor';

async function main(): Promise<void> {
  const payload = await buildApiContractsPayload(process.cwd(), API_CONTRACTS_CONFIG);
  process.stdout.write(JSON.stringify(payload));
}

void main();
