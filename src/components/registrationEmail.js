export const registrationEmail = (
  name,
  pid,
  test,
  packName,
  amount,
  email,
  {
    orderId = "",
    supportEmail = "igts.dhanak@gmail.com",
    portalUrl = "https://igts.dhanakiist.org/registered-tests",
  } = {}
) => {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>IGTS Dhanak 2027 · Payment &amp; Registration Confirmed</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f1f5f9;padding:32px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:10px;overflow:hidden;border:1px solid #cbd5e1;">
          <tr>
            <td style="background-color:#0b1526;padding:24px 32px;text-align:center;">
              <p style="margin:0 0 6px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#cbd5e1;font-weight:700;">
                IIST · DHANAK 2027
              </p>
              <h1 style="margin:0;font-size:22px;line-height:1.3;color:#ffffff;font-weight:700;">
                IGTS GATE 2027 Test Series
              </h1>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <h2 style="margin:0 0 10px;font-size:19px;color:#0f172a;text-align:center;">
                Payment &amp; Registration Confirmed
              </h2>
              <p style="margin:0 0 22px;font-size:14px;line-height:1.6;color:#475569;text-align:center;">
                Hello <strong>${name}</strong>, thank you for registering! Your enrollment for the <strong>IGTS GATE 2027 Mock Test Series</strong> is now active.
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:16px 20px;margin-bottom:24px;">
                <tr>
                  <td style="padding:6px 0;font-size:14px;color:#475569;"><strong>Participant:</strong></td>
                  <td style="padding:6px 0;font-size:14px;color:#0f172a;text-align:right;">${name}</td>
                </tr>
                <tr>
                  <td style="padding:6px 0;font-size:14px;color:#475569;"><strong>Email:</strong></td>
                  <td style="padding:6px 0;font-size:14px;color:#0f172a;text-align:right;">${email}</td>
                </tr>
                <tr>
                  <td style="padding:6px 0;font-size:14px;color:#475569;"><strong>Branch / Stream:</strong></td>
                  <td style="padding:6px 0;font-size:14px;color:#0f172a;text-align:right;">${test}</td>
                </tr>
                <tr>
                  <td style="padding:6px 0;font-size:14px;color:#475569;"><strong>Package:</strong></td>
                  <td style="padding:6px 0;font-size:14px;color:#0f172a;text-align:right;">${packName}</td>
                </tr>
                <tr>
                  <td style="padding:6px 0;font-size:14px;color:#475569;"><strong>Amount Paid:</strong></td>
                  <td style="padding:6px 0;font-size:14px;color:#15803d;font-weight:700;text-align:right;">₹ ${amount}/-</td>
                </tr>
                ${
                  orderId
                    ? `<tr>
                  <td style="padding:6px 0;font-size:14px;color:#475569;"><strong>Order ID:</strong></td>
                  <td style="padding:6px 0;font-size:13px;color:#0f172a;font-family:monospace;text-align:right;">${orderId}</td>
                </tr>`
                    : ""
                }
                <tr>
                  <td style="padding:6px 0;font-size:14px;color:#475569;"><strong>Ticket / Payment Ref:</strong></td>
                  <td style="padding:6px 0;font-size:13px;color:#0f172a;font-family:monospace;text-align:right;">${pid}</td>
                </tr>
              </table>
              <div style="text-align:center;margin-bottom:22px;">
                <a href="${portalUrl}" style="display:inline-block;padding:13px 28px;background-color:#0f4c81;color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;border-radius:8px;">
                  Open My Mock Tests &rarr;
                </a>
              </div>
              <p style="margin:0;font-size:13px;line-height:1.6;color:#64748b;text-align:center;">
                Access your GATE 2027 CBT papers from <strong>Dashboard &rarr; My Tests</strong> on a laptop, desktop, or tablet at any time (your 180-minute exam timer starts when you begin).
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#f8fafc;padding:18px 32px;text-align:center;border-top:1px solid #e2e8f0;">
              <p style="margin:0 0 6px;font-size:13px;color:#334155;">
                Need help? Contact us at
                <a href="mailto:${supportEmail}" style="color:#0f4c81;text-decoration:underline;">${supportEmail}</a>
              </p>
              <p style="margin:0;font-size:12px;color:#64748b;">
                © 2027 Dhanak · Indian Institute of Space Science and Technology (IIST), Thiruvananthapuram
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
};
