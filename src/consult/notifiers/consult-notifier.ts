/** Delivers a plain-text consult request to the shop. Injected by this class; the module picks the channel. */
export abstract class ConsultNotifier {
  abstract send(text: string): Promise<void>;
}

/** Thrown when the selected channel has no credentials, so the API can answer 503 instead of 502. */
export class NotifierNotConfiguredError extends Error {
  constructor(missingVariables: string) {
    super(`${missingVariables} is not set`);
    this.name = 'NotifierNotConfiguredError';
  }
}
