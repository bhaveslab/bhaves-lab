import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';

// The approved catalogue is versioned in private deployment configuration.
export function readQuestionnaires() {
  const encoded = process.env.DISCOVERY_QUESTIONNAIRES_202611;
  if (!encoded) throw new Error('Missing private Discovery questionnaire configuration');
  const bytes = gunzipSync(Buffer.from(encoded, 'base64'));
  if (createHash('sha256').update(bytes).digest('hex') !== '5f756a6c14159d77fcd04c911e8f4515a61d6ea622feb34588aa6c07e2cd60cb') {
    throw new Error('Discovery questionnaire does not match its approved version');
  }
  return JSON.parse(bytes.toString('utf8'));
}
