from flask import Blueprint, request, jsonify
from flask_jwt_extended import (
    create_access_token, create_refresh_token,
    jwt_required, get_jwt_identity
)
from datetime import datetime
from .. import supabase
from ..utils.auth import hash_password, verify_password
from ..utils.pid_generator import generate_pid

bp = Blueprint('auth', __name__, url_prefix='/api/auth')

@bp.route('/register', methods=['POST'])
def register():
    """Inscription d'un nouvel utilisateur"""
    try:
        data = request.get_json()
        
        # Validation
        required_fields = ['email', 'password', 'first_name', 'last_name', 'role']
        if not all(field in data for field in required_fields):
            return jsonify({'error': 'Missing required fields'}), 400
        
        # Vérifier si l'email existe déjà
        existing = supabase.table('users').select('*').eq('email', data['email']).execute()
        if existing.data:
            return jsonify({'error': 'Email already exists'}), 409
        
        # Hash du mot de passe
        hashed_password = hash_password(data['password'])
        
        # Créer l'utilisateur
        user_data = {
            'email': data['email'],
            'password': hashed_password,
            'first_name': data['first_name'],
            'last_name': data['last_name'],
            'role': data['role'],
            'phone': data.get('phone'),
            'specialty': data.get('specialty'),
            'rpps': data.get('rpps'),
            'is_active': data['role'] == 'patient',  # Patients actifs par défaut
            'created_at': datetime.utcnow().isoformat()
        }
        
        result = supabase.table('users').insert(user_data).execute()
        user = result.data[0]
        
        # Si c'est un patient, créer aussi l'enregistrement patient avec PID
        if data['role'] == 'patient':
            patient_data = {
                'user_id': user['id'],
                'pid': generate_pid(),
                'date_of_birth': data.get('date_of_birth'),
                'gender': data.get('gender'),
                'blood_group': data.get('blood_group'),
                'created_at': datetime.utcnow().isoformat()
            }
            supabase.table('patients').insert(patient_data).execute()
        
        # Supprimer le mot de passe de la réponse
        user.pop('password', None)
        
        return jsonify({
            'message': 'User registered successfully',
            'user': user
        }), 201
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@bp.route('/login', methods=['POST'])
def login():
    """Connexion utilisateur"""
    try:
        data = request.get_json()
        
        if not data.get('email') or not data.get('password'):
            return jsonify({'error': 'Email and password required'}), 400
        
        # Récupérer l'utilisateur
        result = supabase.table('users').select('*').eq('email', data['email']).execute()
        
        if not result.data:
            return jsonify({'error': 'Invalid credentials'}), 401
        
        user = result.data[0]
        
        # Vérifier si l'utilisateur est actif
        if not user.get('is_active'):
            return jsonify({'error': 'Account not activated. Please wait for admin approval.'}), 403
        
        # Vérifier le mot de passe
        if not verify_password(data['password'], user['password']):
            return jsonify({'error': 'Invalid credentials'}), 401
        
        # Créer les tokens JWT
        additional_claims = {
            'role': user['role'],
            'email': user['email']
        }
        
        access_token = create_access_token(
            identity=user['id'],
            additional_claims=additional_claims
        )
        refresh_token = create_refresh_token(
            identity=user['id'],
            additional_claims=additional_claims
        )
        
        # Mettre à jour last_login
        supabase.table('users').update({
            'last_login': datetime.utcnow().isoformat()
        }).eq('id', user['id']).execute()
        
        # Log de connexion
        log_entry = {
            'user_id': user['id'],
            'action': 'LOGIN',
            'ip_address': request.remote_addr,
            'user_agent': request.headers.get('User-Agent'),
            'timestamp': datetime.utcnow().isoformat()
        }
        supabase.table('audit_logs').insert(log_entry).execute()
        
        # Supprimer le mot de passe de la réponse
        user.pop('password', None)
        
        return jsonify({
            'message': 'Login successful',
            'user': user,
            'access_token': access_token,
            'refresh_token': refresh_token
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@bp.route('/refresh', methods=['POST'])
@jwt_required(refresh=True)
def refresh():
    """Rafraîchir le token d'accès"""
    try:
        current_user_id = get_jwt_identity()
        
        # Récupérer l'utilisateur pour les claims
        result = supabase.table('users').select('id, role, email').eq('id', current_user_id).execute()
        
        if not result.data:
            return jsonify({'error': 'User not found'}), 404
        
        user = result.data[0]
        
        additional_claims = {
            'role': user['role'],
            'email': user['email']
        }
        
        new_access_token = create_access_token(
            identity=current_user_id,
            additional_claims=additional_claims
        )
        
        return jsonify({'access_token': new_access_token}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@bp.route('/me', methods=['GET'])
@jwt_required()
def get_current_user():
    """Récupérer les informations de l'utilisateur connecté"""
    try:
        current_user_id = get_jwt_identity()
        
        result = supabase.table('users').select('*').eq('id', current_user_id).execute()
        
        if not result.data:
            return jsonify({'error': 'User not found'}), 404
        
        user = result.data[0]
        user.pop('password', None)
        
        # Si c'est un patient, récupérer aussi les infos patient
        if user['role'] == 'patient':
            patient = supabase.table('patients').select('*').eq('user_id', user['id']).execute()
            if patient.data:
                user['patient_info'] = patient.data[0]
        
        return jsonify({'user': user}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@bp.route('/logout', methods=['POST'])
@jwt_required()
def logout():
    """Déconnexion (côté client, supprimer les tokens)"""
    try:
        current_user_id = get_jwt_identity()
        
        # Log de déconnexion
        log_entry = {
            'user_id': current_user_id,
            'action': 'LOGOUT',
            'ip_address': request.remote_addr,
            'timestamp': datetime.utcnow().isoformat()
        }
        supabase.table('audit_logs').insert(log_entry).execute()
        
        return jsonify({'message': 'Logout successful'}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500