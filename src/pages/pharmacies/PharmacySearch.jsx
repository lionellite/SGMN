import { useState } from 'react'
import { pharmacyService } from '../../services/pharmacyService'
import { FiSearch, FiMapPin, FiPhone, FiNavigation } from 'react-icons/fi'
import { toast } from 'react-hot-toast'
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'

const PharmacySearch = () => {
  const [medications, setMedications] = useState([''])
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [userLocation, setUserLocation] = useState(null)

  const handleAddMedication = () => {
    setMedications([...medications, ''])
  }

  const handleRemoveMedication = (index) => {
    setMedications(medications.filter((_, i) => i !== index))
  }

  const handleMedicationChange = (index, value) => {
    const newMedications = [...medications]
    newMedications[index] = value
    setMedications(newMedications)
  }

  const getUserLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          })
          toast.success('Position obtenue')
        },
        (error) => {
          toast.error('Impossible d\'obtenir votre position')
          console.error(error)
        }
      )
    } else {
      toast.error('Géolocalisation non supportée')
    }
  }

  const handleSearch = async (e) => {
    e.preventDefault()

    const validMedications = medications.filter((med) => med.trim() !== '')
    if (validMedications.length === 0) {
      toast.error('Veuillez entrer au moins un médicament')
      return
    }

    setLoading(true)
    try {
      const data = await pharmacyService.searchMedication({
        medications: validMedications,
        latitude: userLocation?.latitude,
        longitude: userLocation?.longitude,
        radius: 20,
      })
      setResults(data.results)

      if (data.results.every((r) => !r.available)) {
        toast.error('Aucune pharmacie ne dispose de ces médicaments')
      } else {
        toast.success('Recherche effectuée')
      }
    } catch (error) {
      toast.error('Erreur lors de la recherche')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Recherche de pharmacies</h1>
        <p className="mt-1 text-sm text-gray-500">
          Trouvez les pharmacies qui disposent de vos médicaments
        </p>
      </div>

      {/* Search Form */}
      <div className="card">
        <form onSubmit={handleSearch} className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-700">
                Médicaments recherchés
              </label>
              <button
                type="button"
                onClick={handleAddMedication}
                className="text-sm text-primary-600 hover:text-primary-700"
              >
                + Ajouter un médicament
              </button>
            </div>

            <div className="space-y-2">
              {medications.map((medication, index) => (
                <div key={index} className="flex gap-2">
                  <input
                    type="text"
                    value={medication}
                    onChange={(e) => handleMedicationChange(index, e.target.value)}
                    placeholder="Nom du médicament"
                    className="input flex-1"
                  />
                  {medications.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveMedication(index)}
                      className="btn btn-danger"
                    >
                      Retirer
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-4">
            <button
              type="button"
              onClick={getUserLocation}
              className="btn btn-secondary flex items-center gap-2"
            >
              <FiNavigation className="h-4 w-4" />
              {userLocation ? 'Position obtenue' : 'Obtenir ma position'}
            </button>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary flex items-center gap-2"
            >
              <FiSearch className="h-4 w-4" />
              {loading ? 'Recherche...' : 'Rechercher'}
            </button>
          </div>
        </form>
      </div>

      {/* Results */}
      {results.length > 0 && (
        <div className="space-y-6">
          {results.map((result, index) => (
            <div key={index} className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                {result.medication}
              </h3>

              {result.available ? (
                <div className="space-y-3">
                  {result.pharmacies.map((pharmacy, pIndex) => (
                    <div
                      key={pIndex}
                      className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className="font-medium text-gray-900">
                            {pharmacy.pharmacy_name}
                          </h4>
                          <div className="mt-2 space-y-1">
                            <div className="flex items-center gap-2 text-sm text-gray-600">
                              <FiMapPin className="h-4 w-4" />
                              {pharmacy.address}
                              {pharmacy.distance && (
                                <span className="text-primary-600 font-medium">
                                  ({pharmacy.distance} km)
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-sm text-gray-600">
                              <FiPhone className="h-4 w-4" />
                              {pharmacy.phone}
                            </div>
                          </div>
                          <div className="mt-2 flex items-center gap-4">
                            <span className="text-sm text-gray-500">
                              Stock: {pharmacy.quantity} unité(s)
                            </span>
                            {pharmacy.price && (
                              <span className="text-sm font-medium text-green-600">
                                {pharmacy.price} FCFA
                              </span>
                            )}
                          </div>
                        </div>
                        {pharmacy.latitude && pharmacy.longitude && (
                            <a
                            href={`https://www.google.com/maps/dir/?api=1&destination=${pharmacy.latitude},${pharmacy.longitude}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-primary"
                          >
                            Itinéraire
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 bg-red-50 rounded-lg">
                  <FiMapPin className="h-12 w-12 text-red-400 mx-auto mb-2" />
                  <p className="text-red-800 font-medium">
                    Aucune pharmacie ne dispose de ce médicament dans un rayon de 20 km
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default PharmacySearch