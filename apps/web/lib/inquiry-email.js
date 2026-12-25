import nodemailer from 'nodemailer'

const escapeHtml = (value) => String(value ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// True only when every email setting has been filled in.
export const emailReady = () =>
  ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'INQUIRY_TO'].every((name) => process.env[name])

// Never throws: the enquiry is already saved, so a mail problem must not fail the request.
export async function sendInquiryEmail(inquiry) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, INQUIRY_TO } = process.env
  if (!emailReady()) {
    console.warn('SMTP is not configured, so the enquiry was saved but not emailed.')
    return
  }

  const rows = [
    ['Name', inquiry.name],
    ['Email', inquiry.email],
    ['Phone', inquiry.phone || 'N/A'],
    ['Product', inquiry.productTitle || 'N/A'],
    ['Message', inquiry.message],
    ['Date', inquiry.createdAt.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })]
  ]
  try {
    const port = parseInt(SMTP_PORT, 10)
    const transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
      connectionTimeout: 4000,
      greetingTimeout: 4000,
      socketTimeout: 6000
    })
    await transporter.sendMail({
      from: `"Wardrobe Talks" <${SMTP_USER}>`,
      to: INQUIRY_TO,
      replyTo: { name: inquiry.name, address: inquiry.email }, // so that Reply writes to the customer
      subject: `New Lookbook Enquiry from ${inquiry.name.replace(/[\r\n]+/g, ' ')}`,
      text: rows.map(([label, value]) => `${label}: ${value}`).join('\n'),
      html: `<h3>New Lookbook Enquiry Received</h3>${rows
        .map(([label, value]) => `<p><strong>${label}:</strong> ${escapeHtml(value).replace(/\n/g, '<br>')}</p>`).join('')}`
    })
  } catch (err) {
    console.error('Could not email the enquiry:', err.message)
  }
}
