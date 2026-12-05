import 'server-only';

type TurnstileVerifyResponse = {
  success: boolean;
  'error-codes'?: string[];
};

/**
 * Verifies a Cloudflare Turnstile response token via Cloudflare's `siteverify` API.
 * Logs only outcome/error codes (never tokens or secrets).
 */
export async function verifyTurnstileToken({
  secret,
  token,
  remoteIp,
}: {
  secret: string;
  token: string | undefined;
  remoteIp: string;
}): Promise<boolean> {
  if (!token || token.trim().length === 0) {
    return false;
  }

  try {
    const body = new URLSearchParams({
      secret,
      response: token.trim(),
      remoteip: remoteIp,
    });

    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: {'Content-Type': 'application/x-www-form-urlencoded'},
      body: body.toString(),
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      console.error(`Turnstile verification HTTP error: ${response.status}`);
      return false;
    }

    const json = (await response.json()) as TurnstileVerifyResponse;
    if (!json.success) {
      console.warn('Turnstile verification rejected:', json['error-codes'] ?? []);
      return false;
    }
    return true;
  } catch (err) {
    console.error(
      'Turnstile verification request failed:',
      err instanceof Error ? err.message : 'unknown error',
    );
    return false;
  }
}
