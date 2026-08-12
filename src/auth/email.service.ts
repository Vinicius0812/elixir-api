import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'crypto';

type EmailMessage = {
  to: string;
  subject: string;
  text: string;
  idempotencyKey: string;
};

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(private readonly configService: ConfigService) {}

  async sendVerification(email: string, name: string | null, token: string) {
    const link = this.buildLink('verify-email', token);
    await this.send({
      to: email,
      subject: 'Confirme seu e-mail no Elixir',
      text: `Olá, ${name?.trim() || 'amante de coquetelaria'}! Confirme seu e-mail acessando: ${link}`,
      idempotencyKey: this.idempotencyKey('verify', token),
    });
  }

  async sendPasswordReset(email: string, name: string | null, token: string) {
    const link = this.buildLink('reset-password', token);
    await this.send({
      to: email,
      subject: 'Redefina sua senha do Elixir',
      text: `Olá, ${name?.trim() || 'amante de coquetelaria'}! Redefina sua senha acessando: ${link}. Se você não solicitou isso, ignore esta mensagem.`,
      idempotencyKey: this.idempotencyKey('reset', token),
    });
  }

  private async send(message: EmailMessage) {
    const mode = this.configService.get<string>('EMAIL_DELIVERY_MODE') ?? 'log';

    if (mode === 'log') {
      this.logger.log(
        `[email:${message.to}] ${message.subject}: ${message.text}`,
      );
      return;
    }

    const apiKey = this.configService.getOrThrow<string>('RESEND_API_KEY');
    const from = this.configService.getOrThrow<string>('EMAIL_FROM');
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': message.idempotencyKey,
        'User-Agent': 'elixir-api/1.0',
      },
      body: JSON.stringify({
        from,
        to: [message.to],
        subject: message.subject,
        text: message.text,
      }),
    });

    if (!response.ok) {
      const details = await response.text();
      throw new Error(`Email delivery failed (${response.status}): ${details}`);
    }
  }

  private buildLink(path: string, token: string) {
    const baseUrl = (
      this.configService.get<string>('APP_PUBLIC_URL') ?? 'elixir://app'
    ).replace(/\/+$/, '');

    return `${baseUrl}/${path}?token=${encodeURIComponent(token)}`;
  }

  private idempotencyKey(kind: string, token: string) {
    const digest = createHash('sha256')
      .update(token)
      .digest('hex')
      .slice(0, 32);
    return `${kind}-${digest}`;
  }
}
