from twilio.rest import Client
from ..config import Config
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

class NotificationService:
    def __init__(self):
        if Config.TWILIO_ACCOUNT_SID and Config.TWILIO_AUTH_TOKEN:
            self.twilio_client = Client(
                Config.TWILIO_ACCOUNT_SID,
                Config.TWILIO_AUTH_TOKEN
            )
        else:
            self.twilio_client = None
    
    def send_sms(self, to_phone, message):
        """Envoyer un SMS via Twilio"""
        if not self.twilio_client:
            print(f"SMS would be sent to {to_phone}: {message}")
            return False
        
        try:
            message = self.twilio_client.messages.create(
                body=message,
                from_=Config.TWILIO_PHONE_NUMBER,
                to=to_phone
            )
            return True
        except Exception as e:
            print(f"Error sending SMS: {str(e)}")
            return False
    
    def send_email(self, to_email, subject, body, html_body=None):
        """Envoyer un email"""
        try:
            msg = MIMEMultipart('alternative')
            msg['Subject'] = subject
            msg['From'] = Config.MAIL_USERNAME or 'noreply@sgmn-edu.bj'
            msg['To'] = to_email
            
            # Partie texte
            text_part = MIMEText(body, 'plain')
            msg.attach(text_part)
            
            # Partie HTML si fournie
            if html_body:
                html_part = MIMEText(html_body, 'html')
                msg.attach(html_part)
            
            # Envoi
            with smtplib.SMTP(Config.MAIL_SERVER, Config.MAIL_PORT) as server:
                if Config.MAIL_USE_TLS:
                    server.starttls()
                if Config.MAIL_USERNAME and Config.MAIL_PASSWORD:
                    server.login(Config.MAIL_USERNAME, Config.MAIL_PASSWORD)
                server.send_message(msg)
            
            return True
        except Exception as e:
            print(f"Error sending email: {str(e)}")
            return False
    
    def send_reminder(self, patient_data, reminder_type, details):
        """Envoyer un rappel à un patient"""
        phone = patient_data.get('phone')
        email = patient_data.get('email')
        
        if reminder_type == 'appointment':
            message = f"Rappel: Vous avez un rendez-vous le {details['date']} à {details['time']}."
            subject = "Rappel de rendez-vous - SGMN-Édu"
        elif reminder_type == 'medication':
            message = f"Rappel: N'oubliez pas de prendre votre médicament {details['medication']}."
            subject = "Rappel de médicament - SGMN-Édu"
        elif reminder_type == 'vaccination':
            message = f"Rappel: Vaccination {details['vaccine']} prévue."
            subject = "Rappel de vaccination - SGMN-Édu"
        else:
            message = f"Rappel: {details.get('message', 'Vous avez un rappel')}"
            subject = "Rappel - SGMN-Édu"
        
        # Envoyer SMS si numéro disponible
        if phone:
            self.send_sms(phone, message)
        
        # Envoyer email si disponible
        if email:
            self.send_email(email, subject, message)
        
        return True

# Instance globale
notification_service = NotificationService()