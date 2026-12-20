// Node request and response extensions provided by Vercel's Functions runtime.
import type { IncomingMessage, ServerResponse } from 'node:http';

export interface VercelRequest extends IncomingMessage {
  query: Record<string, string | string[]>;
  cookies: Record<string, string>;
  body: any;
}

export interface VercelResponse extends ServerResponse {
  status(code: number): this;
  json(value: unknown): this;
  send(value: unknown): this;
  redirect(statusOrUrl: number | string, url?: string): this;
}
