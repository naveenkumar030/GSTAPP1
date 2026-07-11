import os
import smtplib
import asyncio
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
import random
from datetime import datetime, timedelta
from passlib.context import CryptContext
from jose import jwt
from dotenv import load_dotenv

# Load env vars
load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))

# Secrets
JWT_SECRET = os.getenv("JWT_SECRET", "supersecretkey_change_in_production")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 # 1 day

EMAIL_USER = os.getenv("EMAIL_USER")
EMAIL_PASS = os.getenv("EMAIL_PASS")

import bcrypt

def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))
    except Exception:
        return False

def get_password_hash(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def create_access_token(data: dict, expires_delta: timedelta | None = None) -> str:
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, JWT_SECRET, algorithm=ALGORITHM)
    return encoded_jwt

def decode_access_token(token: str):
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[ALGORITHM])
        return payload
    except jwt.JWTError:
        return None

def generate_otp() -> str:
    return str(random.randint(100000, 999999))

def send_email_sync(to_email: str, subject: str, otp_code: str, purpose: str = "Registration"):
    """Send an OTP email using SMTP SSL. Raises on failure so callers are aware."""
    if not EMAIL_USER or not EMAIL_PASS:
        print("WARNING: Email credentials not configured in .env (EMAIL_USER / EMAIL_PASS). Cannot send OTP.")
        raise RuntimeError("Email service is not configured. Please contact the administrator.")

    # Build HTML email for a better look
    html_body = f"""\
    <html><body style="font-family:Arial,sans-serif;background:#f4f4f4;padding:30px;">
      <div style="max-width:480px;margin:auto;background:#fff;border-radius:10px;padding:32px;box-shadow:0 2px 8px rgba(0,0,0,.08);">
        <h2 style="color:#3c2ada;margin-bottom:8px;">GST ReconGraph</h2>
        <p style="color:#444;font-size:15px;">Your <b>{purpose}</b> OTP code is:</p>
        <div style="font-size:36px;font-weight:bold;letter-spacing:10px;color:#3c2ada;margin:24px 0;text-align:center;">{otp_code}</div>
        <p style="color:#888;font-size:12px;">This code expires in <b>15 minutes</b>. Do not share it with anyone.</p>
        <hr style="border:none;border-top:1px solid #eee;margin:24px 0;">
        <p style="color:#aaa;font-size:11px;">If you did not request this, please ignore this email.</p>
      </div>
    </body></html>
    """

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = EMAIL_USER
    msg["To"] = to_email
    msg.attach(MIMEText(f"Your OTP is: {otp_code}. It expires in 15 minutes.", "plain"))
    msg.attach(MIMEText(html_body, "html"))

    try:
        with smtplib.SMTP_SSL("smtp.gmail.com", 465, timeout=15) as server:
            server.login(EMAIL_USER, EMAIL_PASS)
            server.send_message(msg)
        print(f"OTP email sent successfully to {to_email}")
    except smtplib.SMTPAuthenticationError:
        print(f"SMTP Authentication failed for {EMAIL_USER}. Check EMAIL_USER and EMAIL_PASS in .env")
        raise RuntimeError("Email authentication failed. Please contact the administrator.")
    except Exception as e:
        print(f"Error sending email to {to_email}: {e}")
        raise RuntimeError(f"Failed to send OTP email: {str(e)}")

async def send_email_async(to_email: str, subject: str, otp_code: str, purpose: str = "Registration"):
    """Async wrapper: runs send_email_sync in a thread pool so it doesn't block the event loop."""
    loop = asyncio.get_event_loop()
    await loop.run_in_executor(None, send_email_sync, to_email, subject, otp_code, purpose)
