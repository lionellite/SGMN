from flask import Blueprint, request, jsonify, send_file
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from datetime import datetime, timedelta
import qrcode
import io
import base64
import secrets
from .. import supabase
from ..utils.auth import role_required

bp = Blueprint('prescriptions', __name__, url_prefix='/api/prescriptions')

def generate_qr_code(data):
    """Générer un QR code"""
    qr = qrcode.QRCode(version=1, box_size=10, border=5)
    qr.add_data(data)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    
    buffer = io.BytesIO()
    img.save(buffer, format='PNG')
    buffer.seek(0)
    
    return base64.b64encode(buffer.getvalue()).decode()

@bp.route('', methods=['POST'])
@jwt_required()
@role_required('doctor')
def create_prescription():
    """Créer une ordonnance"""
    try:
        data = request.get_json()
        current_user_id = get_jwt_identity()
        
        # Validation
        required_fields = ['consultation_id', 'medications']
        if not all(field in data for field in required_fields):
            return jsonify({'error': 'Missing required fields'}), 400
        
        if not data['medications'] or len(data['medications']) == 0:
            return jsonify({'error': 'At least one medication is required'}), 400
        
        # Vérifier la consultation
        consultation = supabase.table('consultations').select(
            'id, patient_id, doctor_id'
        ).eq('id', data['consultation_id']).execute()
        
        if not consultation.data:
            return jsonify({'error': 'Consultation not found'}), 404
        
        if consultation.data[0]['doctor_id'] != current_user_id:
            return jsonify({'error': 'Access forbidden'}), 403
        
        # Générer un code unique pour l'ordonnance
        prescription_code = secrets.token_urlsafe(16)
        
        # Créer l'ordonnance
        prescription_data = {
            'consultation_id': data['consultation_id'],
            'patient_id': consultation.data[0]['patient_id'],
            'doctor_id': current_user_id,
            'prescription_code': prescription_code,
            'valid_until': (datetime.utcnow() + timedelta(days=30)).isoformat(),
            'instructions': data.get('instructions'),
            'status': 'active',
            'created_at': datetime.utcnow().isoformat()
        }
        
        result = supabase.table('prescriptions').insert(prescription_data).execute()
        prescription = result.data[0]
        
        # Ajouter les médicaments
        medications_to_insert = []
        for med in data['medications']:
            med_data = {
                'prescription_id': prescription['id'],
                'medication_name': med['name'],
                'medication_code': med.get('code'),  # Code DCI
                'dosage': med['dosage'],
                'frequency': med['frequency'],
                'duration': med['duration'],
                'duration_unit': med.get('duration_unit', 'days'),
                'quantity': med.get('quantity'),
                'instructions': med.get('instructions'),
                'created_at': datetime.utcnow().isoformat()
            }
            medications_to_insert.append(med_data)
        
        meds_result = supabase.table('prescription_medications').insert(medications_to_insert).execute()
        
        # Générer le QR code
        qr_data = {
            'prescription_id': prescription['id'],
            'code': prescription_code,
            'patient_id': prescription['patient_id'],
            'valid_until': prescription['valid_until']
        }
        qr_code_base64 = generate_qr_code(str(qr_data))
        
        # Mettre à jour avec le QR code
        supabase.table('prescriptions').update({
            'qr_code': qr_code_base64
        }).eq('id', prescription['id']).execute()
        
        # Log
        log_entry = {
            'user_id': current_user_id,
            'action': 'CREATE_PRESCRIPTION',
            'resource_type': 'prescription',
            'resource_id': prescription['id'],
            'ip_address': request.remote_addr,
            'timestamp': datetime.utcnow().isoformat()
        }
        supabase.table('audit_logs').insert(log_entry).execute()
        
        # Créer des rappels pour chaque médicament
        for med in meds_result.data:
            reminder_data = {
                'patient_id': prescription['patient_id'],
                'prescription_id': prescription['id'],
                'reminder_type': 'medication',
                'scheduled_date': datetime.utcnow().isoformat(),
                'medication_name': med['medication_name'],
                'frequency': med['frequency'],
                'status': 'pending',
                'created_at': datetime.utcnow().isoformat()
            }
            supabase.table('reminders').insert(reminder_data).execute()
        
        prescription['medications'] = meds_result.data
        prescription['qr_code'] = qr_code_base64
        
        return jsonify({
            'message': 'Prescription created successfully',
            'prescription': prescription
        }), 201
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@bp.route('/patient/<pid>', methods=['GET'])
@jwt_required()
def get_patient_prescriptions(pid):
    """Récupérer toutes les ordonnances d'un patient"""
    try:
        current_user_id = get_jwt_identity()
        claims = get_jwt()
        role = claims.get('role')
        
        # Récupérer le patient
        patient = supabase.table('patients').select('id, user_id').eq('pid', pid).execute()
        if not patient.data:
            return jsonify({'error': 'Patient not found'}), 404
        
        patient_data = patient.data[0]
        
        # Vérifier les permissions
        if role == 'patient' and patient_data['user_id'] != current_user_id:
            return jsonify({'error': 'Access forbidden'}), 403
        
        # Récupérer les ordonnances
        result = supabase.table('prescriptions').select('''
            *,
            doctor:users!prescriptions_doctor_id_fkey(id, first_name, last_name, specialty),
            medications:prescription_medications(*)
        ''').eq('patient_id', patient_data['id']).order('created_at', desc=True).execute()
        
        return jsonify({
            'prescriptions': result.data,
            'total': len(result.data)
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@bp.route('/<int:prescription_id>', methods=['GET'])
@jwt_required()
def get_prescription(prescription_id):
    """Récupérer une ordonnance spécifique"""
    try:
        result = supabase.table('prescriptions').select('''
            *,
            patient:patients(id, pid, user_id),
            doctor:users!prescriptions_doctor_id_fkey(id, first_name, last_name, specialty),
            medications:prescription_medications(*)
        ''').eq('id', prescription_id).execute()
        
        if not result.data:
            return jsonify({'error': 'Prescription not found'}), 404
        
        return jsonify({'prescription': result.data[0]}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@bp.route('/verify/<prescription_code>', methods=['GET'])
def verify_prescription(prescription_code):
    """Vérifier une ordonnance par son code (sans authentification pour pharmaciens)"""
    try:
        result = supabase.table('prescriptions').select('''
            *,
            patient:patients(pid),
            doctor:users!prescriptions_doctor_id_fkey(first_name, last_name, specialty),
            medications:prescription_medications(*)
        ''').eq('prescription_code', prescription_code).execute()
        
        if not result.data:
            return jsonify({'error': 'Prescription not found', 'valid': False}), 404
        
        prescription = result.data[0]
        
        # Vérifier la validité
        valid_until = datetime.fromisoformat(prescription['valid_until'])
        is_valid = valid_until > datetime.utcnow() and prescription['status'] == 'active'
        
        return jsonify({
            'valid': is_valid,
            'prescription': prescription if is_valid else None,
            'message': 'Valid prescription' if is_valid else 'Prescription expired or invalid'
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@bp.route('/<int:prescription_id>/download', methods=['GET'])
@jwt_required()
def download_prescription(prescription_id):
    """Télécharger l'ordonnance en PDF"""
    try:
        # Note: Implémentation simplifiée
        # En production, utiliser une librairie comme ReportLab ou WeasyPrint
        
        result = supabase.table('prescriptions').select('''
            *,
            patient:patients(pid, user:users(first_name, last_name, date_of_birth)),
            doctor:users!prescriptions_doctor_id_fkey(first_name, last_name, specialty, rpps),
            medications:prescription_medications(*)
        ''').eq('id', prescription_id).execute()
        
        if not result.data:
            return jsonify({'error': 'Prescription not found'}), 404
        
        prescription = result.data[0]
        
        # Pour l'instant, retourner les données JSON
        # TODO: Générer un vrai PDF
        
        return jsonify({
            'message': 'PDF generation would happen here',
            'prescription': prescription
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500