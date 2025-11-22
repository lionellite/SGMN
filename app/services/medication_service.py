import requests
from ..config import Config

class MedicationService:
    def __init__(self):
        self.api_url = Config.OPEN_MEDICAMENTS_API
        self.cache = {}
    
    def search_medication(self, query):
        """Rechercher un médicament via l'API OpenMedicaments"""
        try:
            # Vérifier le cache
            if query.lower() in self.cache:
                return self.cache[query.lower()]
            
            # Appel API
            response = requests.get(
                f"{self.api_url}/medicaments",
                params={'q': query},
                timeout=5
            )
            
            if response.status_code == 200:
                data = response.json()
                self.cache[query.lower()] = data
                return data
            else:
                return []
        except Exception as e:
            print(f"Error fetching medications: {str(e)}")
            return []
    
    def get_medication_details(self, medication_code):
        """Obtenir les détails d'un médicament"""
        try:
            response = requests.get(
                f"{self.api_url}/medicaments/{medication_code}",
                timeout=5
            )
            
            if response.status_code == 200:
                return response.json()
            else:
                return None
        except Exception as e:
            print(f"Error fetching medication details: {str(e)}")
            return None

# Instance globale
medication_service = MedicationService()