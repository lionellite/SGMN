from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from datetime import datetime, timedelta
from .. import supabase
from ..utils.auth import role_required

bp = Blueprint('reminders', __name__, url_prefix='/api/reminders')

@bp.route('/patient/<pid>', methods=['GET'])
@jwt_required()
def get_patient_reminders(pid):
    """Récupérer les rappels d'un patient"""
    try:
        current_user_id = get_jwt_identity()
        
        # Récupérer le patient
        patient = supabase.table('patients').select('id, user_id').eq('pid', pid).execute()
        if not patient.data:
            return jsonify({'error': 'Patient not found'}), 404
        
        patient_data = patient.data[0]
        
        # Vérifier les permissions
        if patient_data['user_id'] != current_user_id:
            return jsonify({'error': 'Access forbidden'}), 403
        
        # Récupérer les rappels
        result = supabase.table('reminders').select('*').eq(
            'patient_id', patient_data['id']
        ).eq('status', 'pending').order('scheduled_date').execute()
        
        return jsonify({
            'reminders': result.data,
            'total': len(result.data)
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@bp.route('/upcoming', methods=['GET'])
@jwt_required()
@role_required('doctor', 'nurse', 'admin')
def get_upcoming_reminders():
    """Récupérer les rappels à venir (pour le personnel médical)"""
    try:
        days = int(request.args.get('days', 7))
        
        end_date = (datetime.utcnow() + timedelta(days=days)).isoformat()
        
        result = supabase.table('reminders').select('''
            *,
            patient:patients(pid, user:users(first_name, last_name, phone, email))
        ''').eq('status', 'pending').lte('scheduled_date', end_date).order('scheduled_date').execute()
        
        return jsonify({
            'reminders': result.data,
            'total': len(result.data)
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@bp.route('/<int:reminder_id>/mark-sent', methods=['POST'])
@jwt_required()
@role_required('admin', 'super_admin')
def mark_reminder_sent(reminder_id):
    """Marquer un rappel comme envoyé"""
    try:
        result = supabase.table('reminders').update({
            'status': 'sent',
            'sent_at': datetime.utcnow().isoformat()
        }).eq('id', reminder_id).execute()
        
        if not result.data:
            return jsonify({'error': 'Reminder not found'}), 404
        
        return jsonify({
            'message': 'Reminder marked as sent',
            'reminder': result.data[0]
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500