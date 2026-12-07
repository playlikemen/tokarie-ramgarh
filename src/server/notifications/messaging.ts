import "server-only";

export interface MessagingSendResult {
  status: "sent" | "skipped" | "failed";
  providerMessageId?: string;
  error?: string;
}

export interface MessagingProvider {
  readonly channel: "sms" | "whatsapp";
  send(params: { toPhone: string; body: string }): Promise<MessagingSendResult>;
}

/**
 * Honest no-op provider for SMS / WhatsApp when credentials are absent.
 * Always records delivery outcome as "skipped" rather than faking a send.
 */
export class NoopMessagingProvider implements MessagingProvider {
  readonly channel: "sms" | "whatsapp";

  constructor(channel: "sms" | "whatsapp") {
    this.channel = channel;
  }

  async send(): Promise<MessagingSendResult> {
    return {
      status: "skipped",
      error: `${this.channel.toUpperCase()} provider is not configured.`,
    };
  }
}

export const defaultSmsProvider: MessagingProvider = new NoopMessagingProvider("sms");
export const defaultWhatsappProvider: MessagingProvider = new NoopMessagingProvider("whatsapp");
