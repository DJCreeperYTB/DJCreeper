function configuredProvider(env) {
  return String(env.EMAIL_PROVIDER || '').trim().toLowerCase()
}

function emailAddress(value) {
  const text = String(value || '').trim()
  const match = text.match(/<([^<>]+)>$/)
  return (match ? match[1] : text).trim().toLowerCase()
}

function hasValidEmailShape(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailAddress(value))
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

function htmlText(value) {
  return escapeHtml(value).replace(/\r?\n/g, '<br>')
}

export function brandedEmailHtml({ preheader, eyebrow = 'DJCREEPER SHOP', title, greeting = 'Bonjour,', paragraphs = [], rows = [], callout = '', signature = 'DJCreeper' }) {
  const rowHtml = rows.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:22px 0;background:#f5f8f6;border:1px solid #dce8df;border-radius:14px;overflow:hidden">${rows.map(row => `<tr><td style="padding:11px 14px;border-bottom:1px solid #dce8df;color:#607066;font-size:13px">${htmlText(row.label)}</td><td align="right" style="padding:11px 14px;border-bottom:1px solid #dce8df;color:#17221a;font-size:13px;font-weight:700">${htmlText(row.value)}</td></tr>`).join('')}</table>` : ''
  const paragraphsHtml = paragraphs.map(paragraph => `<p style="margin:0 0 15px;color:#344239;font-size:15px;line-height:1.65">${htmlText(paragraph)}</p>`).join('')
  const calloutHtml = callout ? `<div style="margin:22px 0;padding:16px 18px;border:1px solid #a9e8c6;border-radius:14px;background:#ecfbf2;color:#174b2d;font-size:14px;line-height:1.6"><strong style="color:#087c45">${htmlText(callout)}</strong></div>` : ''
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${htmlText(title)}</title></head><body style="margin:0;padding:0;background:#eef4f0;color:#17221a;font-family:Arial,Helvetica,sans-serif"><div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${htmlText(preheader || title)}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:#eef4f0"><tr><td align="center" style="padding:28px 14px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;max-width:620px;background:#ffffff;border:1px solid #dce8df;border-radius:20px;overflow:hidden"><tr><td style="padding:25px 30px;background:#121a15"><div style="color:#5ff0ad;font-size:24px;line-height:1;font-weight:800;letter-spacing:-.04em">DJCreeper<span style="color:#ffffff">.</span></div><div style="margin-top:8px;color:#a8bbb0;font-size:10px;letter-spacing:.18em;font-weight:700">${htmlText(eyebrow)}</div></td></tr><tr><td style="padding:32px 30px 24px"><div style="margin-bottom:10px;color:#15945b;font-size:11px;letter-spacing:.14em;font-weight:800;text-transform:uppercase">${htmlText(eyebrow)}</div><h1 style="margin:0 0 22px;color:#121a15;font-size:29px;line-height:1.15;letter-spacing:-.03em">${htmlText(title)}</h1><p style="margin:0 0 18px;color:#17221a;font-size:16px;line-height:1.55">${htmlText(greeting)}</p>${paragraphsHtml}${rowHtml}${calloutHtml}<p style="margin:24px 0 0;color:#344239;font-size:15px;line-height:1.65">À bientôt,<br><strong style="color:#121a15">${htmlText(signature)}</strong></p></td></tr><tr><td style="padding:18px 30px;background:#f5f8f6;border-top:1px solid #dce8df"><p style="margin:0;color:#718078;font-size:11px;line-height:1.6">Cet e-mail est une notification automatique liée à ton compte ou à une commande DJCreeper. Si tu as une question, réponds directement à ce message.</p></td></tr></table><p style="margin:15px 0 0;color:#829088;font-size:11px">DJCreeper · Boutique officielle</p></td></tr></table></body></html>`
}

function textToHtml(text) {
  return brandedEmailHtml({ title: 'Notification DJCreeper', paragraphs: String(text || '').split(/\n{2,}/) })
}

function providerError(payload, status) {
  const detail = payload?.message || payload?.error?.message || payload?.error
  return detail ? `Fournisseur e-mail indisponible (${status}) : ${detail}` : `Fournisseur e-mail indisponible (${status}).`
}

export function emailConfiguration(env) {
  const provider = configuredProvider(env)
  const configured = provider === 'resend' && Boolean(env.EMAIL_API_KEY) && hasValidEmailShape(env.EMAIL_FROM)
  const adminTo = String(env.EMAIL_ADMIN_TO || '').trim()
  return Object.freeze({
    provider: provider || 'non configuré',
    configured,
    from: String(env.EMAIL_FROM || '').trim(),
    replyTo: String(env.EMAIL_REPLY_TO || '').trim(),
    adminTo,
    adminToConfigured: hasValidEmailShape(adminTo)
  })
}

const PAYMENT_PROOF_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp'])
const PAYMENT_PROOF_MAX_BYTES = 5 * 1024 * 1024

function bytesToBase64(bytes) {
  let binary = ''
  const chunkSize = 0x8000
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize))
  }
  return btoa(binary)
}

function safeAttachmentName(value, mimeType) {
  const extension = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg'
  const name = String(value || 'preuve-paiement')
    .replace(/\.(png|jpe?g|webp)$/i, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/\.+/g, '.')
    .slice(0, 100)
    .replace(/\.+$/, '')
  return `${name || 'preuve-paiement'}.${extension}`
}

async function paymentProofAttachment(env, paymentProof, configuration, recipient) {
  if (!paymentProof?.storageKey) return null
  if (!configuration.adminToConfigured || recipient !== configuration.adminTo.toLowerCase()) throw new Error('La preuve de paiement est réservée à l’adresse vendeur configurée.')
  if (!String(paymentProof.storageKey).startsWith('payment-proofs/') || !env.PAYMENT_PROOFS) throw new Error('Preuve de paiement indisponible pour l’e-mail.')
  const mimeType = String(paymentProof.mimeType || '')
  if (!PAYMENT_PROOF_TYPES.has(mimeType)) throw new Error('Format de preuve de paiement refusé pour l’e-mail.')
  const object = await env.PAYMENT_PROOFS.get(paymentProof.storageKey)
  if (!object) throw new Error('Preuve de paiement indisponible pour l’e-mail.')
  const bytes = new Uint8Array(await object.arrayBuffer())
  if (bytes.byteLength > PAYMENT_PROOF_MAX_BYTES) throw new Error('Preuve de paiement trop volumineuse pour l’e-mail.')
  return { filename: safeAttachmentName(paymentProof.fileName, mimeType), content: bytesToBase64(bytes), content_type: mimeType }
}

export async function sendTransactionalEmail(env, { to, subject, text, html, paymentProof, idempotencyKey }) {
  const configuration = emailConfiguration(env)
  if (!configuration.configured) {
    if (!configuration.provider || configuration.provider === 'non configuré') return { sent: false, skipped: true }
    throw new Error('Configuration e-mail incomplète.')
  }
  const recipient = emailAddress(to)
  if (!hasValidEmailShape(recipient) || !String(subject || '').trim() || !String(text || '').trim()) throw new Error('E-mail transactionnel invalide.')
  const attachment = await paymentProofAttachment(env, paymentProof, configuration, recipient)
  const body = {
    from: configuration.from,
    to: [recipient],
    subject: String(subject).trim().slice(0, 180),
    text: String(text).trim(),
    html: html || textToHtml(text)
  }
  if (attachment) body.attachments = [attachment]
  if (configuration.replyTo) {
    if (!hasValidEmailShape(configuration.replyTo)) throw new Error('Adresse de réponse e-mail invalide.')
    body.reply_to = configuration.replyTo
  }
  const headers = {
    Authorization: `Bearer ${env.EMAIL_API_KEY}`,
    'Content-Type': 'application/json',
    'User-Agent': 'DJCreeper-Shop-Worker/1.1'
  }
  if (idempotencyKey) headers['Idempotency-Key'] = String(idempotencyKey).slice(0, 256)
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers,
    body: JSON.stringify(body)
  })
  const payload = await response.json().catch(() => null)
  if (!response.ok) throw new Error(providerError(payload, response.status))
  return { sent: true, id: payload?.id || null }
}

export function queueTransactionalEmail(ctx, env, message) {
  if (!ctx?.waitUntil || !message?.to) return
  ctx.waitUntil(sendTransactionalEmail(env, message).catch(error => {
    console.error('Transactional email failed', error?.message || 'unknown error')
  }))
}
