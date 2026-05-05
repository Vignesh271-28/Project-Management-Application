require('dotenv').config();
const nodemailer = require('nodemailer');

async function testConnection() {
  console.log('Testing SMTP Connection with:', {
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    user: process.env.EMAIL_USER
  });

  const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: parseInt(process.env.EMAIL_PORT),
    secure: process.env.EMAIL_PORT == 465,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  try {
    await transporter.verify();
    console.log('✅ SMTP Connection verified successfully!');
    
    // Attempt a test email
    const info = await transporter.sendMail({
      from: '"System Test" <' + process.env.EMAIL_USER + '>',
      to: process.env.EMAIL_USER,
      subject: 'SMTP Test Connection',
      text: 'If you receive this, your SMTP settings are working perfectly.'
    });
    console.log('✅ Test email sent: ' + info.messageId);
  } catch (error) {
    console.error('❌ SMTP Connection failed:', error.message);
  }
}

testConnection();
