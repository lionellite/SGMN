import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm, useFieldArray } from 'react-hook-form'
import { prescriptionService } from '../../services/prescriptionService'
import { FiPlus, FiTrash2 } from 'react-icons/fi'
import { toast } from 'react-hot-toast'

const PrescriptionForm = () => {
  const [isLoading, setIsLoading] = useState(false)
  const navigate = useNavigate()

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      medications: [{ name: '', dosage: '', frequency: '', duration: '' }],
    },
  })

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'medications',
  })

  const onSubmit = async (data) => {
    setIsLoading(true)
    try {
      await prescriptionService.createPrescription(data)
      toast.success('Ordonnance créée avec succès')
      navigate('/prescriptions')
    } catch (error) {
      toast.error('Erreur lors de la création')
      console.error(error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Nouvelle ordonnance</h1>
        <p className="mt-1 text-sm text-gray-500">
          Créer une ordonnance numérique
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-6">
        {/* Medications */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-gray-900">Médicaments</h3>
            <button
              type="button"
              onClick={() =>
                append({ name: '', dosage: '', frequency: '', duration: '' })
              }
              className="btn btn-secondary flex items-center gap-2"
            >
              <FiPlus className="h-4 w-4" />
              Ajouter
            </button>
          </div>

          <div className="space-y-4">
            {fields.map((field, index) => (
              <div
                key={field.id}
                className="p-4 border border-gray-200 rounded-lg space-y-3"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">
                    Médicament {index + 1}
                  </span>
                  {fields.length > 1 && (
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <FiTrash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="md:col-span-2">
                    <input
                      {...register(`medications.${index}.name`, {
                        required: 'Nom requis',
                      })}
                      placeholder="Nom du médicament"
                      className="input"
                    />
                    {errors.medications?.[index]?.name && (
                      <p className="mt-1 text-sm text-red-600">
                        {errors.medications[index].name.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <input
                      {...register(`medications.${index}.dosage`, {
                        required: 'Dosage requis',
                      })}
                      placeholder="Dosage (ex: 500mg)"
                      className="input"
                    />
                  </div>

                  <div>
                    <input
                      {...register(`medications.${index}.frequency`, {
                        required: 'Fréquence requise',
                      })}
                      placeholder="Fréquence (ex: 3x/jour)"
                      className="input"
                    />
                  </div>

                  <div>
                    <input
                      {...register(`medications.${index}.duration`, {
                        required: 'Durée requise',
                      })}
                      placeholder="Durée (ex: 7 jours)"
                      className="input"
                    />
                  </div>

                  <div>
                    <input
                      type="number"
                      {...register(`medications.${index}.quantity`)}
                      placeholder="Quantité"
                      className="input"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Instructions */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Instructions générales
          </label>
          <textarea
            rows={3}
            {...register('instructions')}
            className="input"
            placeholder="Instructions supplémentaires pour le patient..."
          />
        </div>

        {/* Submit */}
        <div className="flex gap-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="btn btn-secondary flex-1"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={isLoading}
            className="btn btn-primary flex-1"
          >
            {isLoading ? 'Création...' : 'Créer l\'ordonnance'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default PrescriptionForm