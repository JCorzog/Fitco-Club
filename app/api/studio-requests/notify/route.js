import { NextResponse } from 'next/server';
import { SITE_EMAILS } from '../../../../lib/constants';
import { normalizeExternalUrl, normalizeInstagramHandle } from '../../../../lib/monetization';
import {
  isAllowedRequestOrigin,
  getClientIp,
  checkRateLimit,
} from '../../../../lib/security';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };
const MAX_BODY_BYTES = 4096;

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildLinkHtml(rawLink) {
  const trimmed = String(rawLink || '').trim();
  if (!trimmed) {
    return '<span style="color:#6b7280;">No proporcionado</span>';
  }

  let href = null;
  if (trimmed.startsWith('@')) {
    const handle = normalizeInstagramHandle(trimmed);
    if (/^[a-zA-Z0-9._]{1,30}$/.test(handle)) {
      href = `https://instagram.com/${encodeURIComponent(handle)}`;
    }
  } else if (/^[a-zA-Z0-9_]{2,30}$/.test(trimmed)) {
    href = `https://instagram.com/${encodeURIComponent(trimmed)}`;
  } else {
    href = normalizeExternalUrl(trimmed);
  }

  if (href) {
    return `<a href="${escapeHtml(href)}" style="color:#E66C5A;text-decoration:underline;">${escapeHtml(trimmed)}</a>`;
  }

  return escapeHtml(trimmed);
}

export async function POST(request) {
  try {
    if (!isAllowedRequestOrigin(request)) {
      return NextResponse.json(
        { ok: false, sent: false, reason: 'forbidden_origin' },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const clientIp = getClientIp(request);
    const rate = checkRateLimit('studio_request_notify', clientIp, {
      limit: 5,
      windowMs: 10 * 60 * 1000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { ok: false, sent: false, reason: 'rate_limited' },
        {
          status: 429,
          headers: {
            ...NO_STORE_HEADERS,
            'Retry-After': String(rate.retryAfterSec),
          },
        }
      );
    }

    const contentLength = Number(request.headers.get('content-length') || 0);
    if (contentLength > MAX_BODY_BYTES) {
      return NextResponse.json(
        { ok: false, sent: false, reason: 'payload_too_large' },
        { status: 413, headers: NO_STORE_HEADERS }
      );
    }

    const rawText = await request.text().catch(() => '');
    if (rawText.length > MAX_BODY_BYTES) {
      return NextResponse.json(
        { ok: false, sent: false, reason: 'payload_too_large' },
        { status: 413, headers: NO_STORE_HEADERS }
      );
    }

    let body = {};
    try {
      body = rawText ? JSON.parse(rawText) : {};
    } catch {
      body = {};
    }

    const studioName = String(body?.studio_name || '')
      .replace(/[\r\n]+/g, ' ')
      .trim()
      .slice(0, 120);
    const zone = String(body?.zone || '')
      .replace(/[\r\n]+/g, ' ')
      .trim()
      .slice(0, 80);
    const instagramOrLink = String(body?.instagram_or_link || '')
      .trim()
      .slice(0, 200);
    const contactEmail = String(body?.contact_email || '')
      .replace(/[\r\n]+/g, '')
      .trim()
      .slice(0, 160);
    const hasValidReplyEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail);

    if (!studioName) {
      return NextResponse.json(
        { ok: true, sent: false, reason: 'missing_studio_name' },
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { ok: true, sent: false, reason: 'missing_api_key' },
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    const adminUrl = 'https://orzaguide.com/admin';
    const contactEmailRow = contactEmail
      ? `
            <tr>
              <td style="padding:10px 0;font-size:12px;color:#52606D;">
                Correo de contacto
              </td>
              <td style="padding:10px 0;font-size:14px;color:#102132;">
                <a href="mailto:${escapeHtml(contactEmail)}" style="color:#E66C5A;text-decoration:underline;">${escapeHtml(contactEmail)}</a>
              </td>
            </tr>`
      : '';
    const linkBorderStyle = contactEmail
      ? 'border-bottom:1px solid rgba(16,33,50,0.08);'
      : '';

    const html = `
      <div style="background-color:#FAF8F5;padding:32px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#102132;">
        <div style="max-width:540px;margin:0 auto;background:#FFFFFF;border-radius:16px;border:1px solid rgba(16,33,50,0.08);padding:28px;">
          <p style="margin:0 0 8px 0;font-size:11px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:#E66C5A;">
            Orza Guide · Solicitudes
          </p>
          <h1 style="margin:0 0 18px 0;font-size:22px;line-height:1.25;color:#102132;">
            Nueva solicitud de estudio
          </h1>
          <table style="width:100%;border-collapse:collapse;margin-bottom:22px;">
            <tr>
              <td style="padding:10px 0;border-bottom:1px solid rgba(16,33,50,0.08);font-size:12px;color:#52606D;width:140px;">
                Estudio
              </td>
              <td style="padding:10px 0;border-bottom:1px solid rgba(16,33,50,0.08);font-size:14px;font-weight:600;color:#102132;">
                ${escapeHtml(studioName)}
              </td>
            </tr>
            <tr>
              <td style="padding:10px 0;border-bottom:1px solid rgba(16,33,50,0.08);font-size:12px;color:#52606D;">
                Zona / Colonia
              </td>
              <td style="padding:10px 0;border-bottom:1px solid rgba(16,33,50,0.08);font-size:14px;color:#102132;">
                ${escapeHtml(zone || 'No especificada')}
              </td>
            </tr>
            <tr>
              <td style="padding:10px 0;${linkBorderStyle}font-size:12px;color:#52606D;">
                Instagram / Sitio
              </td>
              <td style="padding:10px 0;${linkBorderStyle}font-size:14px;color:#102132;">
                ${buildLinkHtml(instagramOrLink)}
              </td>
            </tr>${contactEmailRow}
          </table>
          <a href="${adminUrl}" style="display:inline-block;background-color:#102132;color:#FAF8F5;text-decoration:none;font-size:13px;font-weight:600;padding:12px 20px;border-radius:999px;">
            Revisar en Panel Maestro
          </a>
          <p style="margin:18px 0 0 0;font-size:11px;color:#7B8794;">
            Enlace directo: <a href="${adminUrl}" style="color:#102132;">${adminUrl}</a>
          </p>
        </div>
      </div>
    `.trim();

    const resendPayload = {
      from: `Orza Guide <${SITE_EMAILS.general}>`,
      to: [SITE_EMAILS.studios],
      subject: `Nueva solicitud de estudio: ${studioName}`,
      html,
    };
    if (hasValidReplyEmail) {
      resendPayload.reply_to = contactEmail;
    }

    const resendResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(resendPayload),
    });

    if (!resendResponse.ok) {
      return NextResponse.json(
        { ok: true, sent: false, reason: 'resend_error' },
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(
      { ok: true, sent: true },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { ok: true, sent: false, reason: 'unexpected_error' },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  }
}
