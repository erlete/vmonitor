/**
 * Represents a GitHub webhook job containing delivery information and payload data.
 *
 * This type is used to store incoming GitHub webhook events for processing.
 *
 * @see {@link https://docs.github.com/en/webhooks/webhook-events-and-payloads GitHub Webhook Events Documentation}
 * @see {@link https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries Validating Webhook Deliveries}
 *
 * @property {string} deliveryId - Unique identifier for the webhook delivery (from X-GitHub-Delivery header)
 * @property {string} eventName - The type of GitHub event that triggered the webhook (from X-GitHub-Event header)
 * @property {string} signature256 - HMAC SHA-256 signature for payload verification (from X-Hub-Signature-256 header)
 * @property {string} payload - The raw JSON string containing the webhook event payload
 * @property {string} receivedAt - ISO 8601 formatted timestamp of when the webhook was received
 */
export type GithubWebhookJob = {
  deliveryId: string;
  eventName: string;
  payload: string;
  receivedAt: string;
  signature256: string;
};
