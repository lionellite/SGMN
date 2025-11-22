from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from datetime import datetime
from .. import supabase
from ..utils.auth import role_required
from ..utils.pid_generator import validate_pid

bp = Blueprint('patients', __name__, url_prefix='/api/patients')

@bp.route('', methods=['GET'])
@jwt_required()
@role_required('doctor', 'nurse', 'admin', 'super_admin')
def get_patients():
    """Liste tous les patients avec filtres"""
    try:
        # Paramètres de recherche
        search = request.args.get('search', '')
        page = int(request.args.get('page', 1))
        per_page = int(request.args.get('per_page', 20))
        
        # Query de base
        query = supabase.table('patients').select('''
            *,
            user:users(id, first_name, last_name, email, phone)
        ''')
        
        # Recherche
        if search:
            # Recherche par PID, nom, prénom
            query = query.or_(f'pid.ilike.%{search}%')
        
        # Pagination
        start = (page - 1) * per_page
        end = start + per_page - 1
        
        result = query.range(start, end).execute()
        
        # Count total
        count_result = supabase.table('patients').select('id', count='exact').execute()
        total = count_result.count
        
        return jsonify({
            'patients': result.data,
            'pagination': {
                'page': page,
                'per_page': per_page,
                'total': total,
                'pages': (total + per_page - 1) // per_page
            }
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@bp.route('/<pid>', methods=['GET'])
@jwt_required()
def get_patient(pid):
    """Récupérer un patient par PID"""
    try:
        if not validate_pid(pid):
            return jsonify({'error': 'Invalid PID format'}), 400
        
        current_user_id = get_jwt_identity()
        claims = get_jwt()
        role = claims.get('role')
        
        # Récupérer le patient
        result = supabase.table('patients').select('''
            *,
            user:users(id, first_name, last_name, email, phone, created_at),
            allergies(*),
            vaccinations(*)
        ''').eq('pid', pid).execute()
        
        if not result.data:
            return jsonify({'error': 'Patient not found'}), 404
        
        patient = result.data[0]
        
        # Vérifier les permissions (patient ne peut voir que son propre dossier)
        if role == 'patient' and patient['user_id'] != current_user_id:
            return jsonify({'error': 'Access forbidden'}), 403
        
        # Log d'accès
        log_entry = {
            'user_id': current_user_id,
            'action': 'VIEW_PATIENT',
            'resource_type': 'patient',
            'resource_id': patient['id'],
            'ip_address': request.remote_addr,
            'timestamp': datetime.utcnow().isoformat()
        }
        supabase.table('audit_logs').insert(log_entry).execute()
        
        return jsonify({'patient': patient}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@bp.route('/<pid>', methods=['PUT'])
@jwt_required()
@role_required('doctor', 'nurse', 'admin')
def update_patient(pid):
    """Mettre à jour un patient"""
    try:
        if not validate_pid(pid):
            return jsonify({'error': 'Invalid PID format'}), 400
        
        data = request.get_json()
        current_user_id = get_jwt_identity()
        
        # Vérifier que le patient existe
        result = supabase.table('patients').select('*').eq('pid', pid).execute()
        if not result.data:
            return jsonify({'error': 'Patient not found'}), 404
        
        patient = result.data[0]
        
        # Champs autorisés à la mise à jour
        allowed_fields = [
            'date_of_birth', 'gender', 'blood_group', 'address',
            'emergency_contact', 'medical_history', 'photo_url'
        ]
        
        update_data = {k: v for k, v in data.items() if k in allowed_fields}
        update_data['updated_at'] = datetime.utcnow().isoformat()
        
        # Mise à jour
        result = supabase.table('patients').update(update_data).eq('pid', pid).execute()
        
        # Log
        log_entry = {
            'user_id': current_user_id,
            'action': 'UPDATE_PATIENT',
            'resource_type': 'patient',
            'resource_id': patient['id'],
            'details': update_data,
            'ip_address': request.remote_addr,
            'timestamp': datetime.utcnow().isoformat()
        }
        supabase.table('audit_logs').insert(log_entry).execute()
        
        return jsonify({
            'message': 'Patient updated successfully',
            'patient': result.data[0]
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@bp.route('/<pid>/allergies', methods=['POST'])
@jwt_required()
@role_required('doctor', 'nurse')
def add_allergy(pid):
    """Ajouter une allergie"""
    try:
        data = request.get_json()
        current_user_id = get_jwt_identity()
        
        # Récupérer le patient
        patient = supabase.table('patients').select('id').eq('pid', pid).execute()
        if not patient.data:
            return jsonify({'error': 'Patient not found'}), 404
        
        allergy_data = {
            'patient_id': patient.data[0]['id'],
            'allergen': data['allergen'],
            'reaction': data.get('reaction'),
            'severity': data.get('severity', 'moderate'),
            'recorded_by': current_user_id,
            'recorded_at': datetime.utcnow().isoformat()
        }
        
        result = supabase.table('allergies').insert(allergy_data).execute()
        
        return jsonify({
            'message': 'Allergy added successfully',
            'allergy': result.data[0]
        }), 201
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500