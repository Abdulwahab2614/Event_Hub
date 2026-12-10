const nodemailer = require('nodemailer');
let transport;
function getTransport() {
  if (transport) return transport;
  transport = process.env.SMTP_HOST
    ? nodemailer.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT) || 587, auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined })
    : nodemailer.createTransport({ jsonTransport: true }); // no SMTP configured: emails are logged instead
  return transport;
}
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function sendConfirmation({ to, name, event, registration }) {
  const link = `${process.env.APP_URL || 'http://localhost:5173'}/registration/${registration.registrationId}`;
  const info = await getTransport().sendMail({
    from: process.env.MAIL_FROM || 'EventHub <no-reply@eventhub.local>', to,
    subject: `You're registered: ${event.name}`,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px">
      <h2>You're registered, ${esc(name)}!</h2>
      <p>Thanks for registering for <b>${esc(event.name)}</b>.</p>
      <p><b>Registration ID:</b> ${esc(registration.registrationId)}<br/><b>Ticket:</b> ${esc(registration.ticketName)}<br/>
      <b>When:</b> ${esc(event.date)} ${esc(event.startTime)} - ${esc(event.endTime)}<br/>
      <b>Where:</b> ${esc(event.mode === 'online' ? 'Online' : event.venue)}</p>
      <p><a href="${esc(link)}">View your ticket and QR code</a></p></div>`,
  });
  if (!process.env.SMTP_HOST) console.log('[mail:dev] confirmation for', to, '->', link);
  return info;
}
module.exports = { sendConfirmation };
