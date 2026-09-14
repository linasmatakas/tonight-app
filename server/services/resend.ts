import { Resend } from 'resend';

let resendClient: Resend | undefined;

export function getResendClient(): Resend | undefined {
  const apiKey = process.env.RESEND_API_KEY || 're_icqcxb5J_gdGBQCoDwDWqtKXjCstou7nU';
  if (!apiKey) {return undefined;}
  if (!resendClient) {
    resendClient = new Resend(apiKey);
  }
  return resendClient;
}
