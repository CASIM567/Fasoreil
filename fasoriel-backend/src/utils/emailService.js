const nodemailer = require('nodemailer');

/**
 * Service intelligent d'envoi d'emails.
 */
const sendWelcomeEmail = async (email, password, name, customSettings = null) => {
  const settings = customSettings || {
    email_user: process.env.EMAIL_USER,
    email_pass: process.env.EMAIL_PASS,
    company_name: 'Direction Faso Riel'
  };

  const hasCredentials = settings.email_user && settings.email_pass;

  if (!hasCredentials) {
    console.log("\n[📧 SIMULATION EMAIL - MODE DÉVELOPPEMENT]");
    console.log(`De: "Direction Faso Riel" <admin@fasoriel.com>`);
    console.log(`À: ${email}`);
    console.log(`Sujet: Faso Riel - Vos accès professionnels`);
    console.log("---------------------------------------------------------");
    console.log(`Bonjour ${name},`);
    console.log(`Bienvenue chez Faso Riel. Voici vos identifiants :`);
    console.log(`Email : ${email}`);
    console.log(`Mot de passe temporaire : ${password}`);
    console.log("---------------------------------------------------------\n");
    return { success: true, simulated: true };
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: settings.email_user,
      pass: settings.email_pass
    }
  });

  const mailOptions = {
    from: `"${settings.company_name || 'Direction Faso Riel'}" <${settings.email_user}>`,
    to: email,
    subject: `Bienvenue chez ${settings.company_name || 'Faso Riel'} - Vos accès`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
        <h2 style="color: #2563eb;">Bienvenue chez ${settings.company_name || 'Faso Riel'}, ${name} !</h2>
        <p>Un compte technicien a été créé pour vous sur notre plateforme par l'administrateur.</p>
        <p>Voici vos identifiants de connexion :</p>
        <div style="background: #f8fafc; padding: 15px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 5px 0;"><strong>Email :</strong> ${email}</p>
          <p style="margin: 5px 0;"><strong>Mot de passe temporaire :</strong> <span style="color: #e11d48; font-family: monospace; font-size: 1.2em;">${password}</span></p>
        </div>
        <p style="color: #64748b; font-size: 0.9em;">⚠️ Par mesure de sécurité, vous devrez changer ce mot de passe dès votre première connexion dans votre profil.</p>
        <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
        <p style="font-size: 0.8em; color: #94a3b8; text-align: center;">© ${new Date().getFullYear()} ${settings.company_name || 'Direction Faso Riel'}. Message automatique.</p>
      </div>
    `
  };

  return transporter.sendMail(mailOptions);
};

module.exports = { sendWelcomeEmail };
