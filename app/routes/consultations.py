from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from datetime import datetime, timedelta
from .. import supabase
from ..utils.auth import role_required
from ..utils.pid_generator import validate_pid

bp = Blueprint('consultations', __name__, url_prefix='/api/consultations')

@bp.route('', methods=['POST'])
@jwt_required()
@role_required('doctor', 'nurse')
def create_consultation():
    """Créer une nouvelle consultation"""
    try:
        data = request.get_json()
        current_user_id = get_jwt_identity()
        
        # Validation
        required_fields = ['patient_pid', 'reason', 'diagnosis']
        if not all(field in data for field in required_fields):
            return jsonify({'error': 'Missing required fields'}), 400
        
        # Vérifier que le patient existe
        patient = supabase.table('patients').select('id').eq('pid', data['patient_pid']).execute()
        if not patient.data:
            return jsonify({'error': 'Patient not found'}), 404
        
        patient_id = patient.data[0]['id']
        
        # Créer la consultation
        consultation_data = {
            'patient_id': patient_id,
            'doctor_id': current_user_id,
            'consultation_date': data.get('consultation_date', datetime.utcnow().isoformat()),
            'reason': data['reason'],
            'diagnosis': data['diagnosis'],
            'diagnosis_code': data.get('diagnosis_code'),  # ICD-11
            'notes': data.get('notes'),
            'treatment_plan': data.get('treatment_plan'),
            'follow_up_date': data.get('follow_up_date'),
            'status': 'completed',
            'created_at': datetime.utcnow().isoformat()
        }
        
        result = supabase.table('consultations').insert(consultation_data).execute()
        consultation = result.data[0]
        
        # Ajouter les constantes vitales si fournies
        if 'vitals' in data:
            vitals_data = {
                'consultation_id': consultation['id'],
                'patient_id': patient_id,
                'weight': data['vitals'].get('weight'),
                'height': data['vitals'].get('height'),
                'blood_pressure_systolic': data['vitals'].get('blood_pressure_systolic'),
                'blood_pressure_diastolic': data['vitals'].get('blood_pressure_diastolic'),
                'heart_rate': data['vitals'].get('heart_rate'),
                'temperature': data['vitals'].get('temperature'),
                'spo2': data['vitals'].get('spo2'),
                'recorded_by': current_user_id,
                'recorded_at': datetime.utcnow().isoformat()
            }
            
            # Calculer l'IMC si poids et taille disponibles
            if vitals_data['weight'] and vitals_data['height']:
                height_m = vitals_data['height'] / 100
                vitals_data['bmi'] = round(vitals_data['weight'] / (height_m ** 2), 2)
            
            supabase.table('vitals').insert(vitals_data).execute()
        
        # Log
        log_entry = {
            'user_id': current_user_id,
            'action': 'CREATE_CONSULTATION',
            'resource_type': 'consultation',
            'resource_id': consultation['id'],
            'ip_address': request.remote_addr,
            'timestamp': datetime.utcnow().isoformat()
        }
        supabase.table('audit_logs').insert(log_entry).execute()
        
        # Créer un rappel si follow_up_date est défini
        if consultation_data.get('follow_up_date'):
            reminder_data = {
                'patient_id': patient_id,
                'consultation_id': consultation['id'],
                'reminder_type': 'follow_up',
                'scheduled_date': consultation_data['follow_up_date'],
                'status': 'pending',
                'created_at': datetime.utcnow().isoformat()
            }
            supabase.table('reminders').insert(reminder_data).execute()
        
        return jsonify({
            'message': 'Consultation created successfully',
            'consultation': consultation
        }), 201
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@bp.route('/patient/<pid>', methods=['GET'])
@jwt_required()
def get_patient_consultations(pid):
    """Récupérer toutes les consultations d'un patient"""
    try:
        if not validate_pid(pid):
            return jsonify({'error': 'Invalid PID format'}), 400
        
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
        
        # Récupérer les consultations
        result = supabase.table('consultations').select('''
            *,
            doctor:users!consultations_doctor_id_fkey(id, first_name, last_name, specialty),
            vitals(*)
        ''').eq('patient_id', patient_data['id']).order('consultation_date', desc=True).execute()
        
        return jsonify({
            'consultations': result.data,
            'total': len(result.data)
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@bp.route('/<int:consultation_id>', methods=['GET'])
@jwt_required()
def get_consultation(consultation_id):
    """Récupérer une consultation spécifique"""
    try:
        current_user_id = get_jwt_identity()
        claims = get_jwt()
        role = claims.get('role')
        
        result = supabase.table('consultations').select('''
            *,
            patient:patients(id, pid, user_id),
            doctor:users!consultations_doctor_id_fkey(id, first_name, last_name, specialty),
            vitals(*)
        ''').eq('id', consultation_id).execute()
        
        if not result.data:
            return jsonify({'error': 'Consultation not found'}), 404
        
        consultation = result.data[0]
        
        # Vérifier les permissions
        if role == 'patient' and consultation['patient']['user_id'] != current_user_id:
            return jsonify({'error': 'Access forbidden'}), 403
        
        return jsonify({'consultation': consultation}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@bp.route('/<int:consultation_id>', methods=['PUT'])
@jwt_required()
@role_required('doctor')
def update_consultation(consultation_id):
    """Mettre à jour une consultation"""
    try:
        data = request.get_json()
        current_user_id = get_jwt_identity()
        
        # Vérifier que la consultation existe et appartient au médecin
        consultation = supabase.table('consultations').select('*').eq('id', consultation_id).execute()
        if not consultation.data:
            return jsonify({'error': 'Consultation not found'}), 404
        
        if consultation.data[0]['doctor_id'] != current_user_id:
            return jsonify({'error': 'Access forbidden'}), 403
        
        # Champs autorisés
        allowed_fields = [
            'reason', 'diagnosis', 'diagnosis_code', 'notes',
            'treatment_plan', 'follow_up_date', 'status'
        ]
        
        update_data = {k: v for k, v in data.items() if k in allowed_fields}
        update_data['updated_at'] = datetime.utcnow().isoformat()
        
        result = supabase.table('consultations').update(update_data).eq('id', consultation_id).execute()
        
        # Log
        log_entry = {
            'user_id': current_user_id,
            'action': 'UPDATE_CONSULTATION',
            'resource_type': 'consultation',
            'resource_id': consultation_id,
            'details': update_data,
            'ip_address': request.remote_addr,
            'timestamp': datetime.utcnow().isoformat()
        }
        supabase.table('audit_logs').insert(log_entry).execute()
        
        return jsonify({
            'message': 'Consultation updated successfully',
            'consultation': result.data[0]
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@bp.route('/stats', methods=['GET'])
@jwt_required()
@role_required('admin', 'super_admin')
def get_consultation_stats():
    """Statistiques des consultations"""
    try:
        # Consultations par mois (6 derniers mois)
        six_months_ago = (datetime.utcnow() - timedelta(days=180)).isoformat()
        
        consultations = supabase.table('consultations').select('consultation_date').gte(
            'consultation_date', six_months_ago
        ).execute()
        
        # Total consultations
        total = len(consultations.data)
        
        # Grouper par mois
        monthly_stats = {}
        for cons in consultations.data:
            date = datetime.fromisoformat(cons['consultation_date'])
            month_key = date.strftime('%Y-%m')
            monthly_stats[month_key] = monthly_stats.get(month_key, 0) + 1
        
        # Top diagnostics
        all_consultations = supabase.table('consultations').select('diagnosis').execute()
        diagnosis_count = {}
        for cons in all_consultations.data:
            diag = cons.get('diagnosis', 'Unknown')
            diagnosis_count[diag] = diagnosis_count.get(diag, 0) + 1
        
        top_diagnoses = sorted(diagnosis_count.items(), key=lambda x: x[1], reverse=True)[:10]
        
        return jsonify({
            'total_consultations': total,
            'monthly_consultations': monthly_stats,
            'top_diagnoses': [{'diagnosis': k, 'count': v} for k, v in top_diagnoses]
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500