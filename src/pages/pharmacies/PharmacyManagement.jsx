import { useEffect, useState } from 'react'
import { pharmacyService } from '../../services/pharmacyService'
import { FiPlus, FiEdit, FiPackage } from 'react-icons/fi'
import { toast } from 'react-hot-toast'
import { useForm } from 'react-hook-form'

const PharmacyManagement = () => {
  const [pharmacy, setPharmacy] = useState(null)
  const [stock, setStock] = useState([])
  const [loading, setLoading] = useState(true)
  const [showStockForm, setShowStockForm] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm()

  useEffect(() => {
    loadPharmacyData()
  }, [])

  const loadPharmacyData = async () => {
    try {
      setLoading(true)
      // TODO: Get pharmacy ID from user
      const pharmacyId = 1
      const [pharmacyData, stockData] = await Promise.all([
        pharmacyService.getPharmacy(pharmacyId),
        pharmacyService.getStock(pharmacyId),
      ])
      setPharmacy(pharmacyData.pharmacy)
      setStock(stockData.stock || [])
    } catch (error) {
      toast.error('Erreur lors du chargement')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const onSubmitStock = async (data) => {
    try {
      await pharmacyService.updateStock(pharmacy.id, data)
      toast.success('Stock mis à jour')
      setShowStockForm(false)
      reset()
      loadPharmacyData()
    } catch (error) {
      toast.error('Erreur lors de la mise à jour')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gestion pharmacie</h1>
          <p className="mt-1 text-sm text-gray-500">
            Gérez votre stock de médicaments
          </p>
        </div>
        <button
          onClick={() => setShowStockForm(!showStockForm)}
          className="btn btn-primary flex items-center gap-2"
        >
          <FiPlus className="h-4 w-4" />
          {showStockForm ? 'Annuler' : 'Ajouter stock'}
        </button>
      </div>

      {/* Pharmacy Info */}
      {pharmacy && (
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Informations de la pharmacie
          </h2>
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-sm font-medium text-gray-500">Nom</dt>
              <dd className="mt-1 text-sm text-gray-900">{pharmacy.name}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Téléphone</dt>
              <dd className="mt-1 text-sm text-gray-900">{pharmacy.phone}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-sm font-medium text-gray-500">Adresse</dt>
              <dd className="mt-1 text-sm text-gray-900">{pharmacy.address}</dd>
            </div>
          </dl>
        </div>
      )}

      {/* Add/Update Stock Form */}
      {showStockForm && (
        <form onSubmit={handleSubmit(onSubmitStock)} className="card space-y-4">
          <h3 className="text-lg font-semibold text-gray-900">
            Ajouter/Mettre à jour stock
          </h3>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nom du médicament *
            </label>
            <input
              type="text"
              {...register('medication_name', { required: 'Nom requis' })}
              className="input"
              placeholder="Ex: Paracétamol"
            />
            {errors.medication_name && (
              <p className="mt-1 text-sm text-red-600">
                {errors.medication_name.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Code médicament
              </label>
              <input
                type="text"
                {...register('medication_code')}
                className="input"
                placeholder="Code DCI"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Quantité *
              </label>
              <input
                type="number"
                {...register('quantity', { required: 'Quantité requise', min: 0 })}
                className="input"
                placeholder="0"
              />
              {errors.quantity && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.quantity.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Prix (FCFA)
              </label>
              <input
                type="number"
                step="0.01"
                {...register('price')}
                className="input"
                placeholder="0.00"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Date d'expiration
              </label>
              <input
                type="date"
                {...register('expiry_date')}
                className="input"
                min={new Date().toISOString().split('T')[0]}
              />
            </div>
          </div>

          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => {
                setShowStockForm(false)
                reset()
              }}
              className="btn btn-secondary flex-1"
            >
              Annuler
            </button>
            <button type="submit" className="btn btn-primary flex-1">
              Enregistrer
            </button>
          </div>
        </form>
      )}

      {/* Stock List */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Stock de médicaments
        </h2>

        {stock.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead>
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Médicament
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Code
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Quantité
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Prix
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Expiration
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {stock.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <FiPackage className="h-5 w-5 text-gray-400 mr-3" />
                        <span className="text-sm font-medium text-gray-900">
                          {item.medication_name}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm text-gray-500">
                        {item.medication_code || '-'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          item.quantity === 0
                            ? 'bg-red-100 text-red-800'
                            : item.quantity < 10
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-green-100 text-green-800'
                        }`}
                      >
                        {item.quantity}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {item.price ? `${item.price} FCFA` : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {item.expiry_date
                        ? new Date(item.expiry_date).toLocaleDateString('fr-FR')
                        : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => {
                          reset({
                            medication_name: item.medication_name,
                            medication_code: item.medication_code,
                            quantity: item.quantity,
                            price: item.price,
                            expiry_date: item.expiry_date,
                          })
                          setShowStockForm(true)
                        }}
                        className="text-primary-600 hover:text-primary-900 inline-flex items-center gap-1"
                      >
                        <FiEdit className="h-4 w-4" />
                        Modifier
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-12">
            <FiPackage className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Aucun stock
            </h3>
            <p className="text-sm text-gray-500 mb-4">
              Commencez par ajouter des médicaments à votre stock
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default PharmacyManagement