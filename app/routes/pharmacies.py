from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from datetime import datetime, timedelta
import math
from .. import supabase
from ..utils.auth import role_required

bp = Blueprint('pharmacies', __name__, url_prefix='/api/pharmacies')

def calculate_distance(lat1, lon1, lat2, lon2):
    """Calculer la distance entre deux points (formule Haversine) en km"""
    R = 6371  # Rayon de la Terre en km
    
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    
    a = (math.sin(dlat / 2) ** 2 +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
         math.sin(dlon / 2) ** 2)
    
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    distance = R * c
    
    return round(distance, 2)

@bp.route('', methods=['POST'])
@jwt_required()
@role_required('pharmacist', 'admin', 'super_admin')
def create_pharmacy():
    """Créer une pharmacie"""
    try:
        data = request.get_json()
        current_user_id = get_jwt_identity()
        
        # Validation
        required_fields = ['name', 'address', 'latitude', 'longitude', 'phone']
        if not all(field in data for field in required_fields):
            return jsonify({'error': 'Missing required fields'}), 400
        
        pharmacy_data = {
            'name': data['name'],
            'address': data['address'],
            'city': data.get('city', 'Cotonou'),
            'latitude': data['latitude'],
            'longitude': data['longitude'],
            'phone': data['phone'],
            'email': data.get('email'),
            'opening_hours': data.get('opening_hours'),
            'is_24h': data.get('is_24h', False),
            'manager_id': current_user_id,
            'status': 'pending',  # Nécessite validation admin
            'created_at': datetime.utcnow().isoformat()
        }
        
        result = supabase.table('pharmacies').insert(pharmacy_data).execute()
        
        return jsonify({
            'message': 'Pharmacy created successfully. Awaiting admin approval.',
            'pharmacy': result.data[0]
        }), 201
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@bp.route('', methods=['GET'])
def get_pharmacies():
    """Liste des pharmacies (publique)"""
    try:
        # Paramètres de recherche
        lat = request.args.get('latitude', type=float)
        lon = request.args.get('longitude', type=float)
        radius = request.args.get('radius', 20, type=float)  # Rayon en km
        medication = request.args.get('medication')
        
        # Récupérer toutes les pharmacies actives
        query = supabase.table('pharmacies').select('*').eq('status', 'active')
        
        result = query.execute()
        pharmacies = result.data
        
        # Filtrer par distance si coordonnées fournies
        if lat and lon:
            for pharmacy in pharmacies:
                if pharmacy['latitude'] and pharmacy['longitude']:
                    pharmacy['distance'] = calculate_distance(
                        lat, lon,
                        pharmacy['latitude'], pharmacy['longitude']
                    )
                else:
                    pharmacy['distance'] = None
            
            # Filtrer par rayon
            pharmacies = [p for p in pharmacies if p['distance'] and p['distance'] <= radius]
            
            # Trier par distance
            pharmacies.sort(key=lambda x: x['distance'] if x['distance'] else float('inf'))
        
        # Filtrer par disponibilité médicament si spécifié
        if medication:
            pharmacy_ids = [p['id'] for p in pharmacies]
            
            stock_result = supabase.table('pharmacy_stock').select(
                'pharmacy_id'
            ).in_('pharmacy_id', pharmacy_ids).ilike(
                'medication_name', f'%{medication}%'
            ).gt('quantity', 0).execute()
            
            available_pharmacy_ids = [s['pharmacy_id'] for s in stock_result.data]
            pharmacies = [p for p in pharmacies if p['id'] in available_pharmacy_ids]
        
        return jsonify({
            'pharmacies': pharmacies,
            'total': len(pharmacies)
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@bp.route('/<int:pharmacy_id>', methods=['GET'])
def get_pharmacy(pharmacy_id):
    """Détails d'une pharmacie"""
    try:
        result = supabase.table('pharmacies').select('''
            *,
            manager:users(id, first_name, last_name, phone, email)
        ''').eq('id', pharmacy_id).execute()
        
        if not result.data:
            return jsonify({'error': 'Pharmacy not found'}), 404
        
        return jsonify({'pharmacy': result.data[0]}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@bp.route('/<int:pharmacy_id>/stock', methods=['GET'])
def get_pharmacy_stock(pharmacy_id):
    """Récupérer le stock d'une pharmacie"""
    try:
        search = request.args.get('search', '')
        
        query = supabase.table('pharmacy_stock').select('*').eq('pharmacy_id', pharmacy_id)
        
        if search:
            query = query.ilike('medication_name', f'%{search}%')
        
        result = query.order('medication_name').execute()
        
        return jsonify({
            'stock': result.data,
            'total': len(result.data)
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@bp.route('/<int:pharmacy_id>/stock', methods=['POST'])
@jwt_required()
@role_required('pharmacist', 'admin')
def add_stock(pharmacy_id):
    """Ajouter/mettre à jour du stock"""
    try:
        data = request.get_json()
        current_user_id = get_jwt_identity()
        
        # Vérifier que la pharmacie appartient à l'utilisateur
        pharmacy = supabase.table('pharmacies').select('manager_id').eq('id', pharmacy_id).execute()
        if not pharmacy.data:
            return jsonify({'error': 'Pharmacy not found'}), 404
        
        claims = get_jwt()
        if claims.get('role') != 'admin' and pharmacy.data[0]['manager_id'] != current_user_id:
            return jsonify({'error': 'Access forbidden'}), 403
        
        # Vérifier si le médicament existe déjà
        existing = supabase.table('pharmacy_stock').select('*').eq(
            'pharmacy_id', pharmacy_id
        ).eq('medication_name', data['medication_name']).execute()
        
        if existing.data:
            # Mettre à jour
            stock_data = {
                'quantity': data['quantity'],
                'price': data.get('price'),
                'expiry_date': data.get('expiry_date'),
                'updated_at': datetime.utcnow().isoformat(),
                'updated_by': current_user_id
            }
            
            result = supabase.table('pharmacy_stock').update(stock_data).eq(
                'id', existing.data[0]['id']
            ).execute()
            
            message = 'Stock updated successfully'
        else:
            # Créer
            stock_data = {
                'pharmacy_id': pharmacy_id,
                'medication_name': data['medication_name'],
                'medication_code': data.get('medication_code'),
                'quantity': data['quantity'],
                'price': data.get('price'),
                'expiry_date': data.get('expiry_date'),
                'created_at': datetime.utcnow().isoformat(),
                'updated_by': current_user_id
            }
            
            result = supabase.table('pharmacy_stock').insert(stock_data).execute()
            message = 'Stock added successfully'
        
        # Log
        log_entry = {
            'user_id': current_user_id,
            'action': 'UPDATE_STOCK',
            'resource_type': 'pharmacy_stock',
            'resource_id': result.data[0]['id'],
            'details': stock_data,
            'ip_address': request.remote_addr,
            'timestamp': datetime.utcnow().isoformat()
        }
        supabase.table('audit_logs').insert(log_entry).execute()
        
        return jsonify({
            'message': message,
            'stock': result.data[0]
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@bp.route('/search-medication', methods=['POST'])
def search_medication():
    """Rechercher un médicament dans toutes les pharmacies"""
    try:
        data = request.get_json()
        
        medications = data.get('medications', [])
        lat = data.get('latitude')
        lon = data.get('longitude')
        radius = data.get('radius', 20)
        
        if not medications:
            return jsonify({'error': 'No medications specified'}), 400
        
        results = []
        
        for medication in medications:
            # Rechercher le stock
            stock_query = supabase.table('pharmacy_stock').select('''
                *,
                pharmacy:pharmacies(*)
            ''').ilike('medication_name', f'%{medication}%').gt('quantity', 0).execute()
            
            available_pharmacies = []
            
            for stock in stock_query.data:
                pharmacy = stock['pharmacy']
                
                # Calculer la distance si coordonnées fournies
                if lat and lon and pharmacy['latitude'] and pharmacy['longitude']:
                    distance = calculate_distance(
                        lat, lon,
                        pharmacy['latitude'], pharmacy['longitude']
                    )
                    
                    if distance <= radius:
                        available_pharmacies.append({
                            'pharmacy_id': pharmacy['id'],
                            'pharmacy_name': pharmacy['name'],
                            'address': pharmacy['address'],
                            'phone': pharmacy['phone'],
                            'distance': distance,
                            'quantity': stock['quantity'],
                            'price': stock['price'],
                            'latitude': pharmacy['latitude'],
                            'longitude': pharmacy['longitude']
                        })
                else:
                    available_pharmacies.append({
                        'pharmacy_id': pharmacy['id'],
                        'pharmacy_name': pharmacy['name'],
                        'address': pharmacy['address'],
                        'phone': pharmacy['phone'],
                        'distance': None,
                        'quantity': stock['quantity'],
                        'price': stock['price'],
                        'latitude': pharmacy['latitude'],
                        'longitude': pharmacy['longitude']
                    })
            
            # Trier par distance
            if lat and lon:
                available_pharmacies.sort(key=lambda x: x['distance'] if x['distance'] else float('inf'))
            
            results.append({
                'medication': medication,
                'available': len(available_pharmacies) > 0,
                'pharmacies': available_pharmacies[:10]  # Top 10
            })
        
        return jsonify({
            'results': results,
            'search_coordinates': {'latitude': lat, 'longitude': lon} if lat and lon else None
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@bp.route('/deliver', methods=['POST'])
@jwt_required()
@role_required('pharmacist')
def deliver_prescription():
    """Délivrer une ordonnance"""
    try:
        data = request.get_json()
        current_user_id = get_jwt_identity()
        
        # Validation
        required_fields = ['prescription_code', 'pharmacy_id']
        if not all(field in data for field in required_fields):
            return jsonify({'error': 'Missing required fields'}), 400
        
        # Vérifier la pharmacie
        pharmacy = supabase.table('pharmacies').select('*').eq('id', data['pharmacy_id']).execute()
        if not pharmacy.data:
            return jsonify({'error': 'Pharmacy not found'}), 404
        
        if pharmacy.data[0]['manager_id'] != current_user_id:
            return jsonify({'error': 'Access forbidden'}), 403
        
        # Vérifier l'ordonnance
        prescription = supabase.table('prescriptions').select('''
            *,
            medications:prescription_medications(*)
        ''').eq('prescription_code', data['prescription_code']).execute()
        
        if not prescription.data:
            return jsonify({'error': 'Prescription not found'}), 404
        
        prescription_data = prescription.data[0]
        
        # Vérifier la validité
        valid_until = datetime.fromisoformat(prescription_data['valid_until'])
        if valid_until < datetime.utcnow():
            return jsonify({'error': 'Prescription expired'}), 400
        
        if prescription_data['status'] != 'active':
            return jsonify({'error': 'Prescription already used or cancelled'}), 400
        
        # Vérifier le stock et décrémenter
        delivered_items = []
        insufficient_stock = []
        
        for med in prescription_data['medications']:
            stock = supabase.table('pharmacy_stock').select('*').eq(
                'pharmacy_id', data['pharmacy_id']
            ).ilike('medication_name', f'%{med["medication_name"]}%').execute()
            
            if not stock.data or stock.data[0]['quantity'] < (med['quantity'] or 1):
                insufficient_stock.append(med['medication_name'])
            else:
                # Décrémenter le stock
                new_quantity = stock.data[0]['quantity'] - (med['quantity'] or 1)
                supabase.table('pharmacy_stock').update({
                    'quantity': new_quantity,
                    'updated_at': datetime.utcnow().isoformat()
                }).eq('id', stock.data[0]['id']).execute()
                
                delivered_items.append({
                    'medication': med['medication_name'],
                    'quantity': med['quantity'] or 1,
                    'price': stock.data[0]['price']
                })
        
        if insufficient_stock:
            return jsonify({
                'error': 'Insufficient stock',
                'medications': insufficient_stock
            }), 400
        
        # Créer l'enregistrement de délivrance
        delivery_data = {
            'prescription_id': prescription_data['id'],
            'pharmacy_id': data['pharmacy_id'],
            'pharmacist_id': current_user_id,
            'delivered_at': datetime.utcnow().isoformat(),
            'items': delivered_items,
            'total_amount': sum(item['price'] * item['quantity'] for item in delivered_items if item['price']),
            'notes': data.get('notes')
        }
        
        delivery_result = supabase.table('deliveries').insert(delivery_data).execute()
        
        # Marquer l'ordonnance comme utilisée
        supabase.table('prescriptions').update({
            'status': 'delivered',
            'delivered_at': datetime.utcnow().isoformat()
        }).eq('id', prescription_data['id']).execute()
        
        # Log
        log_entry = {
            'user_id': current_user_id,
            'action': 'DELIVER_PRESCRIPTION',
            'resource_type': 'prescription',
            'resource_id': prescription_data['id'],
            'details': delivery_data,
            'ip_address': request.remote_addr,
            'timestamp': datetime.utcnow().isoformat()
        }
        supabase.table('audit_logs').insert(log_entry).execute()
        
        return jsonify({
            'message': 'Prescription delivered successfully',
            'delivery': delivery_result.data[0]
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@bp.route('/deliveries/patient/<pid>', methods=['GET'])
@jwt_required()
def get_patient_deliveries(pid):
    """Historique des délivrances d'un patient"""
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
        
        # Récupérer les délivrances via les prescriptions
        prescriptions = supabase.table('prescriptions').select('id').eq(
            'patient_id', patient_data['id']
        ).execute()
        
        prescription_ids = [p['id'] for p in prescriptions.data]
        
        if not prescription_ids:
            return jsonify({'deliveries': [], 'total': 0}), 200
        
        deliveries = supabase.table('deliveries').select('''
            *,
            pharmacy:pharmacies(name, address, phone),
            pharmacist:users!deliveries_pharmacist_id_fkey(first_name, last_name)
        ''').in_('prescription_id', prescription_ids).order('delivered_at', desc=True).execute()
        
        return jsonify({
            'deliveries': deliveries.data,
            'total': len(deliveries.data)
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500