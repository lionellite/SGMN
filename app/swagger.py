from flask import jsonify
from flask_swagger_ui import get_swaggerui_blueprint

SWAGGER_URL = '/api/docs'
API_URL = '/api/swagger.json'

swaggerui_blueprint = get_swaggerui_blueprint(
    SWAGGER_URL,
    API_URL,
    config={
        'app_name': "SGMN-Édu API"
    }
)

swagger_spec = {
    "openapi": "3.0.0",
    "info": {
        "title": "SGMN-Édu API",
        "description": "API du Système de Gestion Médicale Numérique Éducatif",
        "version": "1.0.0",
        "contact": {
            "name": "SGMN-Édu Support",
            "email": "support@sgmn-edu.bj"
        }
    },
    "servers": [
        {
            "url": "http://localhost:5000/api",
            "description": "Serveur de développement"
        }
    ],
    "components": {
        "securitySchemes": {
            "BearerAuth": {
                "type": "http",
                "scheme": "bearer",
                "bearerFormat": "JWT"
            }
        },
        "schemas": {
            "User": {
                "type": "object",
                "properties": {
                    "id": {"type": "string", "format": "uuid"},
                    "email": {"type": "string", "format": "email"},
                    "first_name": {"type": "string"},
                    "last_name": {"type": "string"},
                    "phone": {"type": "string"},
                    "role": {
                        "type": "string",
                        "enum": ["patient", "doctor", "nurse", "pharmacist", "admin", "super_admin"]
                    },
                    "is_active": {"type": "boolean"}
                }
            },
            "Patient": {
                "type": "object",
                "properties": {
                    "id": {"type": "string", "format": "uuid"},
                    "user_id": {"type": "string", "format": "uuid"},
                    "pid": {"type": "string", "example": "P2501ABCDE"},
                    "date_of_birth": {"type": "string", "format": "date"},
                    "gender": {"type": "string", "enum": ["male", "female", "other"]},
                    "blood_group": {"type": "string"},
                    "address": {"type": "string"},
                    "medical_history": {"type": "string"}
                }
            },
            "Consultation": {
                "type": "object",
                "properties": {
                    "id": {"type": "integer"},
                    "patient_id": {"type": "string", "format": "uuid"},
                    "doctor_id": {"type": "string", "format": "uuid"},
                    "consultation_date": {"type": "string", "format": "date-time"},
                    "reason": {"type": "string"},
                    "diagnosis": {"type": "string"},
                    "diagnosis_code": {"type": "string"},
                    "notes": {"type": "string"},
                    "treatment_plan": {"type": "string"},
                    "status": {"type": "string", "enum": ["scheduled", "completed", "cancelled"]}
                }
            },
            "Prescription": {
                "type": "object",
                "properties": {
                    "id": {"type": "integer"},
                    "consultation_id": {"type": "integer"},
                    "patient_id": {"type": "string", "format": "uuid"},
                    "doctor_id": {"type": "string", "format": "uuid"},
                    "prescription_code": {"type": "string"},
                    "valid_until": {"type": "string", "format": "date-time"},
                    "status": {"type": "string", "enum": ["active", "delivered", "expired", "cancelled"]},
                    "medications": {
                        "type": "array",
                        "items": {
                            "type": "object",
                            "properties": {
                                "medication_name": {"type": "string"},
                                "dosage": {"type": "string"},
                                "frequency": {"type": "string"},
                                "duration": {"type": "integer"}
                            }
                        }
                    }
                }
            },
            "Pharmacy": {
                "type": "object",
                "properties": {
                    "id": {"type": "integer"},
                    "name": {"type": "string"},
                    "address": {"type": "string"},
                    "city": {"type": "string"},
                    "latitude": {"type": "number"},
                    "longitude": {"type": "number"},
                    "phone": {"type": "string"},
                    "is_24h": {"type": "boolean"},
                    "status": {"type": "string", "enum": ["pending", "active", "inactive"]}
                }
            },
            "Feedback": {
                "type": "object",
                "properties": {
                    "id": {"type": "integer"},
                    "facility_id": {"type": "integer"},
                    "visit_date": {"type": "string", "format": "date"},
                    "incident_type": {
                        "type": "string",
                        "enum": ["wait_time", "staff_behavior", "treatment_quality", "cleanliness", "equipment", "medication_error", "communication", "other"]
                    },
                    "rating": {"type": "integer", "minimum": 1, "maximum": 5},
                    "description": {"type": "string"},
                    "is_anonymous": {"type": "boolean"},
                    "status": {"type": "string", "enum": ["pending", "in_progress", "resolved"]}
                }
            },
            "Error": {
                "type": "object",
                "properties": {
                    "error": {"type": "string"}
                }
            }
        }
    },
    "paths": {
        "/auth/register": {
            "post": {
                "tags": ["Authentication"],
                "summary": "Inscription d'un nouvel utilisateur",
                "requestBody": {
                    "required": True,
                    "content": {
                        "application/json": {
                            "schema": {
                                "type": "object",
                                "required": ["email", "password", "first_name", "last_name", "role"],
                                "properties": {
                                    "email": {"type": "string", "format": "email"},
                                    "password": {"type": "string", "minLength": 6},
                                    "first_name": {"type": "string"},
                                    "last_name": {"type": "string"},
                                    "phone": {"type": "string"},
                                    "role": {"type": "string", "enum": ["patient", "doctor", "nurse", "pharmacist"]},
                                    "specialty": {"type": "string"},
                                    "rpps": {"type": "string"},
                                    "date_of_birth": {"type": "string", "format": "date"},
                                    "gender": {"type": "string", "enum": ["male", "female", "other"]}
                                }
                            }
                        }
                    }
                },
                "responses": {
                    "201": {
                        "description": "Utilisateur créé avec succès",
                        "content": {
                            "application/json": {
                                "schema": {
                                    "type": "object",
                                    "properties": {
                                        "message": {"type": "string"},
                                        "user": {"$ref": "#/components/schemas/User"}
                                    }
                                }
                            }
                        }
                    },
                    "400": {"description": "Données invalides", "content": {"application/json": {"schema": {"$ref": "#/components/schemas/Error"}}}},
                    "409": {"description": "Email déjà existant", "content": {"application/json": {"schema": {"$ref": "#/components/schemas/Error"}}}}
                }
            }
        },
        "/auth/login": {
            "post": {
                "tags": ["Authentication"],
                "summary": "Connexion utilisateur",
                "requestBody": {
                    "required": True,
                    "content": {
                        "application/json": {
                            "schema": {
                                "type": "object",
                                "required": ["email", "password"],
                                "properties": {
                                    "email": {"type": "string", "format": "email"},
                                    "password": {"type": "string"}
                                }
                            }
                        }
                    }
                },
                "responses": {
                    "200": {
                        "description": "Connexion réussie",
                        "content": {
                            "application/json": {
                                "schema": {
                                    "type": "object",
                                    "properties": {
                                        "message": {"type": "string"},
                                        "user": {"$ref": "#/components/schemas/User"},
                                        "access_token": {"type": "string"},
                                        "refresh_token": {"type": "string"}
                                    }
                                }
                            }
                        }
                    },
                    "401": {"description": "Identifiants invalides"},
                    "403": {"description": "Compte non activé"}
                }
            }
        },
        "/auth/refresh": {
            "post": {
                "tags": ["Authentication"],
                "summary": "Rafraîchir le token d'accès",
                "security": [{"BearerAuth": []}],
                "responses": {
                    "200": {
                        "description": "Token rafraîchi",
                        "content": {
                            "application/json": {
                                "schema": {
                                    "type": "object",
                                    "properties": {
                                        "access_token": {"type": "string"}
                                    }
                                }
                            }
                        }
                    },
                    "401": {"description": "Token invalide"}
                }
            }
        },
        "/auth/me": {
            "get": {
                "tags": ["Authentication"],
                "summary": "Obtenir les informations de l'utilisateur connecté",
                "security": [{"BearerAuth": []}],
                "responses": {
                    "200": {
                        "description": "Informations utilisateur",
                        "content": {
                            "application/json": {
                                "schema": {
                                    "type": "object",
                                    "properties": {
                                        "user": {"$ref": "#/components/schemas/User"}
                                    }
                                }
                            }
                        }
                    },
                    "401": {"description": "Non authentifié"}
                }
            }
        },
        "/patients": {
            "get": {
                "tags": ["Patients"],
                "summary": "Liste des patients",
                "security": [{"BearerAuth": []}],
                "parameters": [
                    {"name": "search", "in": "query", "schema": {"type": "string"}},
                    {"name": "page", "in": "query", "schema": {"type": "integer", "default": 1}},
                    {"name": "per_page", "in": "query", "schema": {"type": "integer", "default": 20}}
                ],
                "responses": {
                    "200": {
                        "description": "Liste des patients",
                        "content": {
                            "application/json": {
                                "schema": {
                                    "type": "object",
                                    "properties": {
                                        "patients": {
                                            "type": "array",
                                            "items": {"$ref": "#/components/schemas/Patient"}
                                        },
                                        "pagination": {
                                            "type": "object",
                                            "properties": {
                                                "page": {"type": "integer"},
                                                "per_page": {"type": "integer"},
                                                "total": {"type": "integer"},
                                                "pages": {"type": "integer"}
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    },
                    "401": {"description": "Non authentifié"},
                    "403": {"description": "Accès refusé"}
                }
            }
        },
        "/patients/{pid}": {
            "get": {
                "tags": ["Patients"],
                "summary": "Obtenir un patient par PID",
                "security": [{"BearerAuth": []}],
                "parameters": [
                    {"name": "pid", "in": "path", "required": True, "schema": {"type": "string"}}
                ],
                "responses": {
                    "200": {
                        "description": "Détails du patient",
                        "content": {
                            "application/json": {
                                "schema": {
                                    "type": "object",
                                    "properties": {
                                        "patient": {"$ref": "#/components/schemas/Patient"}
                                    }
                                }
                            }
                        }
                    },
                    "404": {"description": "Patient non trouvé"}
                }
            },
            "put": {
                "tags": ["Patients"],
                "summary": "Mettre à jour un patient",
                "security": [{"BearerAuth": []}],
                "parameters": [
                    {"name": "pid", "in": "path", "required": True, "schema": {"type": "string"}}
                ],
                "requestBody": {
                    "required": True,
                    "content": {
                        "application/json": {
                            "schema": {
                                "type": "object",
                                "properties": {
                                    "date_of_birth": {"type": "string", "format": "date"},
                                    "gender": {"type": "string"},
                                    "blood_group": {"type": "string"},
                                    "address": {"type": "string"},
                                    "emergency_contact": {"type": "string"},
                                    "medical_history": {"type": "string"}
                                }
                            }
                        }
                    }
                },
                "responses": {
                    "200": {"description": "Patient mis à jour"},
                    "404": {"description": "Patient non trouvé"}
                }
            }
        },
        "/patients/{pid}/allergies": {
            "post": {
                "tags": ["Patients"],
                "summary": "Ajouter une allergie",
                "security": [{"BearerAuth": []}],
                "parameters": [
                    {"name": "pid", "in": "path", "required": True, "schema": {"type": "string"}}
                ],
                "requestBody": {
                    "required": True,
                    "content": {
                        "application/json": {
                            "schema": {
                                "type": "object",
                                "required": ["allergen"],
                                "properties": {
                                    "allergen": {"type": "string"},
                                    "reaction": {"type": "string"},
                                    "severity": {"type": "string", "enum": ["mild", "moderate", "severe"]}
                                }
                            }
                        }
                    }
                },
                "responses": {
                    "201": {"description": "Allergie ajoutée"}
                }
            }
        },
        "/consultations": {
            "post": {
                "tags": ["Consultations"],
                "summary": "Créer une consultation",
                "security": [{"BearerAuth": []}],
                "requestBody": {
                    "required": True,
                    "content": {
                        "application/json": {
                            "schema": {
                                "type": "object",
                                "required": ["patient_pid", "reason", "diagnosis"],
                                "properties": {
                                    "patient_pid": {"type": "string"},
                                    "reason": {"type": "string"},
                                    "diagnosis": {"type": "string"},
                                    "diagnosis_code": {"type": "string"},
                                    "notes": {"type": "string"},
                                    "treatment_plan": {"type": "string"},
                                    "follow_up_date": {"type": "string", "format": "date"},
                                    "vitals": {
                                        "type": "object",
                                        "properties": {
                                            "weight": {"type": "number"},
                                            "height": {"type": "integer"},
                                            "blood_pressure_systolic": {"type": "integer"},
                                            "blood_pressure_diastolic": {"type": "integer"},
                                            "heart_rate": {"type": "integer"},
                                            "temperature": {"type": "number"},
                                            "spo2": {"type": "integer"}
                                        }
                                    }
                                }
                            }
                        }
                    }
                },
                "responses": {
                    "201": {
                        "description": "Consultation créée",
                        "content": {
                            "application/json": {
                                "schema": {
                                    "type": "object",
                                    "properties": {
                                        "message": {"type": "string"},
                                        "consultation": {"$ref": "#/components/schemas/Consultation"}
                                    }
                                }
                            }
                        }
                    }
                }
            }
        },
        "/consultations/patient/{pid}": {
            "get": {
                "tags": ["Consultations"],
                "summary": "Consultations d'un patient",
                "security": [{"BearerAuth": []}],
                "parameters": [
                    {"name": "pid", "in": "path", "required": True, "schema": {"type": "string"}}
                ],
                "responses": {
                    "200": {
                        "description": "Liste des consultations",
                        "content": {
                            "application/json": {
                                "schema": {
                                    "type": "object",
                                    "properties": {
                                        "consultations": {
                                            "type": "array",
                                            "items": {"$ref": "#/components/schemas/Consultation"}
                                        },
                                        "total": {"type": "integer"}
                                    }
                                }
                            }
                        }
                    }
                }
            }
        },
        "/consultations/{id}": {
            "get": {
                "tags": ["Consultations"],
                "summary": "Détails d'une consultation",
                "security": [{"BearerAuth": []}],
                "parameters": [
                    {"name": "id", "in": "path", "required": True, "schema": {"type": "integer"}}
                ],
                "responses": {
                    "200": {
                        "description": "Détails de la consultation",
                        "content": {
                            "application/json": {
                                "schema": {
                                    "type": "object",
                                    "properties": {
                                        "consultation": {"$ref": "#/components/schemas/Consultation"}
                                    }
                                }
                            }
                        }
                    },
                    "404": {"description": "Consultation non trouvée"}
                }
            },
            "put": {
                "tags": ["Consultations"],
                "summary": "Mettre à jour une consultation",
                "security": [{"BearerAuth": []}],
                "parameters": [
                    {"name": "id", "in": "path", "required": True, "schema": {"type": "integer"}}
                ],
                "requestBody": {
                    "content": {
                        "application/json": {
                            "schema": {
                                "type": "object",
                                "properties": {
                                    "reason": {"type": "string"},
                                    "diagnosis": {"type": "string"},
                                    "notes": {"type": "string"},
                                    "treatment_plan": {"type": "string"},
                                    "status": {"type": "string"}
                                }
                            }
                        }
                    }
                },
                "responses": {
                    "200": {"description": "Consultation mise à jour"}
                }
            }
        },
        "/prescriptions": {
            "post": {
                "tags": ["Prescriptions"],
                "summary": "Créer une ordonnance",
                "security": [{"BearerAuth": []}],
                "requestBody": {
                    "required": True,
                    "content": {
                        "application/json": {
                            "schema": {
                                "type": "object",
                                "required": ["consultation_id", "medications"],
                                "properties": {
                                    "consultation_id": {"type": "integer"},
                                    "instructions": {"type": "string"},
                                    "medications": {
                                        "type": "array",
                                        "items": {
                                            "type": "object",
                                            "required": ["name", "dosage", "frequency", "duration"],
                                            "properties": {
                                                "name": {"type": "string"},
                                                "code": {"type": "string"},
                                                "dosage": {"type": "string"},
                                                "frequency": {"type": "string"},
                                                "duration": {"type": "string"},
                                                "quantity": {"type": "integer"},
                                                "instructions": {"type": "string"}
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                },
                "responses": {
                    "201": {
                        "description": "Ordonnance créée",
                        "content": {
                            "application/json": {
                                "schema": {
                                    "type": "object",
                                    "properties": {
                                        "message": {"type": "string"},
                                        "prescription": {"$ref": "#/components/schemas/Prescription"}
                                    }
                                }
                            }
                        }
                    }
                }
            }
        },
        "/prescriptions/patient/{pid}": {
            "get": {
                "tags": ["Prescriptions"],
                "summary": "Ordonnances d'un patient",
                "security": [{"BearerAuth": []}],
                "parameters": [
                    {"name": "pid", "in": "path", "required": True, "schema": {"type": "string"}}
                ],
                "responses": {
                    "200": {
                        "description": "Liste des ordonnances",
                        "content": {
                            "application/json": {
                                "schema": {
                                    "type": "object",
                                    "properties": {
                                        "prescriptions": {
                                            "type": "array",
                                            "items": {"$ref": "#/components/schemas/Prescription"}
                                        },
                                        "total": {"type": "integer"}
                                    }
                                }
                            }
                        }
                    }
                }
            }
        },
        "/prescriptions/verify/{code}": {
            "get": {
                "tags": ["Prescriptions"],
                "summary": "Vérifier une ordonnance (pas d'authentification requise)",
                "parameters": [
                    {"name": "code", "in": "path", "required": True, "schema": {"type": "string"}}
                ],
                "responses": {
                    "200": {
                        "description": "Ordonnance vérifiée",
                        "content": {
                            "application/json": {
                                "schema": {
                                    "type": "object",
                                    "properties": {
                                        "valid": {"type": "boolean"},
                                        "prescription": {"$ref": "#/components/schemas/Prescription"},
                                        "message": {"type": "string"}
                                    }
                                }
                            }
                        }
                    },
                    "404": {"description": "Ordonnance non trouvée"}
                }
            }
        },
        "/pharmacies": {
            "get": {
                "tags": ["Pharmacies"],
                "summary": "Liste des pharmacies (publique)",
                "parameters": [
                    {"name": "latitude", "in": "query", "schema": {"type": "number"}},
                    {"name": "longitude", "in": "query", "schema": {"type": "number"}},
                    {"name": "radius", "in": "query", "schema": {"type": "number", "default": 20}},
                    {"name": "medication", "in": "query", "schema": {"type": "string"}}
                ],
                "responses": {
                    "200": {
                        "description": "Liste des pharmacies",
                        "content": {
                            "application/json": {
                                "schema": {
                                    "type": "object",
                                    "properties": {
                                        "pharmacies": {
                                            "type": "array",
                                            "items": {"$ref": "#/components/schemas/Pharmacy"}
                                        },
                                        "total": {"type": "integer"}
                                    }
                                }
                            }
                        }
                    }
                }
            },
            "post": {
                "tags": ["Pharmacies"],
                "summary": "Créer une pharmacie",
                "security": [{"BearerAuth": []}],
                "requestBody": {
                    "required": True,
                    "content": {
                        "application/json": {
                            "schema": {
                                "type": "object",
                                "required": ["name", "address", "latitude", "longitude", "phone"],
                                "properties": {
                                    "name": {"type": "string"},
                                    "address": {"type": "string"},
                                    "city": {"type": "string"},
                                    "latitude": {"type": "number"},
                                    "longitude": {"type": "number"},
                                    "phone": {"type": "string"},
                                    "email": {"type": "string"},
                                    "opening_hours": {"type": "object"},
                                    "is_24h": {"type": "boolean"}
                                }
                            }
                        }
                    }
                },
                "responses": {
                    "201": {"description": "Pharmacie créée"}
                }
            }
        },
        "/pharmacies/{id}/stock": {
            "get": {
                "tags": ["Pharmacies"],
                "summary": "Stock d'une pharmacie",
                "parameters": [
                    {"name": "id", "in": "path", "required": True, "schema": {"type": "integer"}},
                    {"name": "search", "in": "query", "schema": {"type": "string"}}
                ],
                "responses": {
                    "200": {
                        "description": "Stock de la pharmacie",
                        "content": {
                            "application/json": {
                                "schema": {
                                    "type": "object",
                                    "properties": {
                                        "stock": {
                                            "type": "array",
                                            "items": {
                                                "type": "object",
                                                "properties": {
                                                    "id": {"type": "integer"},
                                                    "medication_name": {"type": "string"},
                                                    "quantity": {"type": "integer"},
                                                    "price": {"type": "number"},
                                                    "expiry_date": {"type": "string", "format": "date"}
                                                }
                                            }
                                        },
                                        "total": {"type": "integer"}
                                    }
                                }
                            }
                        }
                    }
                }
            },
            "post": {
                "tags": ["Pharmacies"],
                "summary": "Ajouter/Mettre à jour du stock",
                "security": [{"BearerAuth": []}],
                "parameters": [
                    {"name": "id", "in": "path", "required": True, "schema": {"type": "integer"}}
                ],
                "requestBody": {
                    "required": True,
                    "content": {
                        "application/json": {
                            "schema": {
                                "type": "object",
                                "required": ["medication_name", "quantity"],
                                "properties": {
                                    "medication_name": {"type": "string"},
                                    "medication_code": {"type": "string"},
                                    "quantity": {"type": "integer"},
                                    "price": {"type": "number"},
                                    "expiry_date": {"type": "string", "format": "date"}
                                }
                            }
                        }
                    }
                },
                "responses": {
                    "200": {"description": "Stock mis à jour"}
                }
            }
        },
        "/pharmacies/search-medication": {
            "post": {
                "tags": ["Pharmacies"],
                "summary": "Rechercher un médicament dans les pharmacies",
                "requestBody": {
                    "required": True,
                    "content": {
                        "application/json": {
                            "schema": {
                                "type": "object",
                                "required": ["medications"],
                                "properties": {
                                    "medications": {
                                        "type": "array",
                                        "items": {"type": "string"}
                                    },
                                    "latitude": {"type": "number"},
                                    "longitude": {"type": "number"},
                                    "radius": {"type": "number", "default": 20}
                                }
                            }
                        }
                    }
                },
                "responses": {
                    "200": {
                        "description": "Résultats de recherche",
                        "content": {
                            "application/json": {
                                "schema": {
                                    "type": "object",
                                    "properties": {
                                        "results": {
                                            "type": "array",
                                            "items": {
                                                "type": "object",
                                                "properties": {
                                                    "medication": {"type": "string"},
                                                    "available": {"type": "boolean"},
                                                    "pharmacies": {
                                                        "type": "array",
                                                        "items": {
                                                            "type": "object",
                                                            "properties": {
                                                                "pharmacy_name": {"type": "string"},
                                                                "address": {"type": "string"},
                                                                "phone": {"type": "string"},
                                                                "distance": {"type": "number"},
                                                                "quantity": {"type": "integer"},
                                                                "price": {"type": "number"}
                                                            }
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        },
        "/feedback": {
            "post": {
                "tags": ["Feedback"],
                "summary": "Créer un feedback",
                "security": [{"BearerAuth": []}],
                "requestBody": {
                    "required": True,
                    "content": {
                        "application/json": {
                            "schema": {
                                "type": "object",
                                "required": ["facility_id", "visit_date", "incident_type", "rating", "description"],
                                "properties": {
                                    "facility_id": {"type": "integer"},
                                    "visit_date": {"type": "string", "format": "date"},
                                    "incident_type": {
                                        "type": "string",
                                        "enum": ["wait_time", "staff_behavior", "treatment_quality", "cleanliness", "equipment", "medication_error", "communication", "other"]
                                    },
                                    "rating": {"type": "integer", "minimum": 1, "maximum": 5},
                                    "description": {"type": "string"},
                                    "is_anonymous": {"type": "boolean"}
                                }
                            }
                        }
                    }
                },
                "responses": {
                    "201": {
                        "description": "Feedback créé",
                        "content": {
                            "application/json": {
                                "schema": {
                                    "type": "object",
                                    "properties": {
                                        "message": {"type": "string"},
                                        "feedback": {"$ref": "#/components/schemas/Feedback"},
                                        "ticket_id": {"type": "integer"}
                                    }
                                }
                            }
                        }
                    },
                    "429": {"description": "Limite de feedback atteinte (1 par 24h)"}
                }
            },
            "get": {
                "tags": ["Feedback"],
                "summary": "Liste tous les feedbacks (admin)",
                "security": [{"BearerAuth": []}],
                "parameters": [
                    {"name": "status", "in": "query", "schema": {"type": "string"}},
                    {"name": "facility_id", "in": "query", "schema": {"type": "integer"}},
                    {"name": "page", "in": "query", "schema": {"type": "integer", "default": 1}},
                    {"name": "per_page", "in": "query", "schema": {"type": "integer", "default": 20}}
                ],
                "responses": {
                    "200": {
                        "description": "Liste des feedbacks",
                        "content": {
                            "application/json": {
                                "schema": {
                                    "type": "object",
                                    "properties": {
                                        "feedback": {
                                            "type": "array",
                                            "items": {"$ref": "#/components/schemas/Feedback"}
                                        },
                                        "pagination": {"type": "object"}
                                    }
                                }
                            }
                        }
                    },
                    "403": {"description": "Accès refusé"}
                }
            }
        },
        "/feedback/my-feedback": {
            "get": {
                "tags": ["Feedback"],
                "summary": "Mes feedbacks",
                "security": [{"BearerAuth": []}],
                "responses": {
                    "200": {
                        "description": "Liste de mes feedbacks",
                        "content": {
                            "application/json": {
                                "schema": {
                                    "type": "object",
                                    "properties": {
                                        "feedback": {
                                            "type": "array",
                                            "items": {"$ref": "#/components/schemas/Feedback"}
                                        },
                                        "total": {"type": "integer"}
                                    }
                                }
                            }
                        }
                    }
                }
            }
        },
        "/feedback/{id}/respond": {
            "post": {
                "tags": ["Feedback"],
                "summary": "Répondre à un feedback",
                "security": [{"BearerAuth": []}],
                "parameters": [
                    {"name": "id", "in": "path", "required": True, "schema": {"type": "integer"}}
                ],
                "requestBody": {
                    "required": True,
                    "content": {
                        "application/json": {
                            "schema": {
                                "type": "object",
                                "required": ["response"],
                                "properties": {
                                    "response": {"type": "string"},
                                    "action_taken": {"type": "string"},
                                    "status": {"type": "string", "enum": ["in_progress", "resolved"]}
                                }
                            }
                        }
                    }
                },
                "responses": {
                    "201": {"description": "Réponse envoyée"}
                }
            }
        },
        "/feedback/stats": {
            "get": {
                "tags": ["Feedback"],
                "summary": "Statistiques des feedbacks",
                "security": [{"BearerAuth": []}],
                "parameters": [
                    {"name": "facility_id", "in": "query", "schema": {"type": "integer"}}
                ],
                "responses": {
                    "200": {
                        "description": "Statistiques",
                        "content": {
                            "application/json": {
                                "schema": {
                                    "type": "object",
                                    "properties": {
                                        "total": {"type": "integer"},
                                        "by_status": {"type": "object"},
                                        "average_rating": {"type": "number"},
                                        "by_incident_type": {"type": "object"},
                                        "average_resolution_time_hours": {"type": "number"},
                                        "monthly_feedback": {"type": "object"}
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    },
    "tags": [
        {"name": "Authentication", "description": "Endpoints d'authentification"},
        {"name": "Patients", "description": "Gestion des patients"},
        {"name": "Consultations", "description": "Gestion des consultations"},
        {"name": "Prescriptions", "description": "Gestion des ordonnances"},
        {"name": "Pharmacies", "description": "Gestion des pharmacies et du stock"},
        {"name": "Feedback", "description": "Gestion des feedbacks et plaintes"}
    ]
}

def get_swagger_json():
    return jsonify(swagger_spec)