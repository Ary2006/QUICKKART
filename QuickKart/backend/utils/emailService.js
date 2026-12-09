const nodemailer = require('nodemailer');

const sendThankYouEmail = async (userEmail, order, pdfBuffer) => {
    try {
        if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
            console.warn("Email feature skipped: EMAIL_USER and EMAIL_PASS missing from your .env file. Invoice will not be emailed.");
            return;
        }

        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS
            }
        });

        const mailOptions = {
            from: `"QuickKart" <${process.env.EMAIL_USER}>`,
            to: userEmail,
            subject: `Thank you for your order! (ID: #${order._id})`,
            html: `
                <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
                    <h2 style="color: #ea2e0e;">QuickKart</h2>
                    <p>Hi there,</p>
                    <p>Thank you for shopping with us! Your order <strong>#${order._id}</strong> has been successfully placed.</p>
                    <p>Attached to this email is a downloadable PDF copy of your invoice.</p>
                    <br/>
                    <p>If you have any questions, feel free to reply to this email.</p>
                    <p>Best regards,<br/>The QuickKart Team</p>
                </div>
            `,
            attachments: [
                {
                    filename: `QuickKart_Invoice_${order._id}.pdf`,
                    content: pdfBuffer,
                    contentType: 'application/pdf'
                }
            ]
        };

        const info = await transporter.sendMail(mailOptions);
        console.log("Thank you email sent successfully:", info.messageId);

    } catch (error) {
        console.error("Failed to send thank you email. Check your SMTP credentials:", error.message);
    }
};

module.exports = { sendThankYouEmail };
