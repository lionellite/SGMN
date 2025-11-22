import random
import string
from datetime import datetime

def generate_pid():
    """
    Génère un Patient ID unique de 10 caractères alphanumériques
    Format: PYYMMXXXXX où YY=année, MM=mois, XXXXX=aléatoire
    """
    now = datetime.now()
    prefix = f"P{now.strftime('%y%m')}"
    suffix = ''.join(random.choices(string.ascii_uppercase + string.digits, k=5))
    return prefix + suffix

def validate_pid(pid):
    """Valide le format d'un PID"""
    if not pid or len(pid) != 10:
        return False
    if not pid.startswith('P'):
        return False
    if not pid[1:5].isdigit():
        return False
    return pid[5:].isalnum()