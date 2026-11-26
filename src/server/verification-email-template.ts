export function verificationEmailHTML(code: string): string {
  if (!/^\d{6}$/.test(code)) throw new Error('Código de verificação inválido.');
  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="color-scheme" content="light" />
  <title>Confirme seu e-mail — CT Trunks</title>
</head>
<body style="margin:0;padding:0;background-color:#f5f5f5;color:#171717;font-family:Arial,Helvetica,sans-serif;-webkit-text-size-adjust:100%;">
  <div style="display:none;font-size:1px;color:#f5f5f5;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">Confirme seu e-mail para continuar no CT Trunks. Seu código é válido por 10 minutos.</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f5f5f5;">
    <tr><td align="center" style="padding:40px 16px;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:520px;">
        <tr><td style="padding:0 0 24px 4px;font-size:24px;font-weight:700;letter-spacing:-1px;color:#111111;">TRUNKS<span style="color:#d92626;">.</span></td></tr>
        <tr><td style="border:1px solid #e5e5e5;border-top:2px solid #d92626;background-color:#ffffff;padding:32px 24px;">
          <p style="margin:0 0 22px;font-size:10px;font-weight:600;line-height:16px;letter-spacing:1.5px;color:#737373;">CT SPARTA / PRIMEIRO ACESSO</p>
          <h1 style="margin:0 0 16px;font-size:26px;font-weight:600;line-height:34px;letter-spacing:-0.7px;color:#171717;">Confirme seu e-mail.</h1>
          <p style="margin:0 0 28px;font-size:14px;line-height:23px;color:#525252;">Use o código abaixo para verificar seu e-mail e continuar seu cadastro no CT Trunks.</p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
            <tr><td align="center" style="padding:24px 12px;background-color:#fafafa;border:1px solid #e5e5e5;border-radius:6px;">
              <p style="margin:0 0 12px;font-family:Arial,Helvetica,sans-serif;font-size:10px;line-height:16px;letter-spacing:1.2px;color:#737373;">SEU CÓDIGO DE VERIFICAÇÃO</p>
              <p style="margin:0;font-family:'Courier New',Courier,monospace;font-size:34px;font-weight:700;line-height:44px;letter-spacing:7px;text-align:center;color:#111111;">${code}</p>
            </td></tr>
          </table>
          <p style="margin:18px 0 28px;font-size:12px;line-height:20px;text-align:center;color:#737373;">Válido por <strong style="font-weight:600;color:#404040;">10 minutos</strong> · Uso único</p>
          <p style="margin:0 0 28px;font-size:14px;line-height:23px;color:#525252;">Depois de verificar o código na tela do cadastro, você poderá criar sua senha e acessar sua conta.</p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
            <tr><td style="border-top:1px solid #eeeeee;padding-top:22px;">
              <p style="margin:0 0 8px;font-size:12px;font-weight:600;line-height:20px;color:#404040;">Não compartilhe este código.</p>
              <p style="margin:0;font-size:12px;line-height:20px;color:#737373;">Se você não solicitou este acesso, pode ignorar esta mensagem. Nenhuma senha será criada sem a verificação.</p>
            </td></tr>
          </table>
        </td></tr>
        <tr><td style="padding:24px 4px 0;">
          <p style="margin:0 0 5px;font-size:12px;font-weight:600;line-height:18px;color:#525252;">CT Sparta Nenem Team · João Felipe Trunks</p>
          <p style="margin:0;font-size:11px;line-height:18px;color:#737373;">Porto Velho, Rondônia<br />Mensagem automática de verificação de acesso.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}
