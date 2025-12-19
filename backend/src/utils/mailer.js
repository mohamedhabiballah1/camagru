// sendMail.js
const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    secure: false,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
});

module.exports = async ({ to, subject, html }) => {
    if (!to) throw new Error("No recipient email provided");

    await transporter.sendMail({
        from: `"Camagru" <${process.env.SMTP_USER}>`,
        to,          // ✅ Must be a string
        subject,
        html,
    });
};
