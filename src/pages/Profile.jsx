import { useState } from 'react'
import { useAuthStore } from '../store/authStore'
import { useForm } from 'react-hook-form'
import { FiUser, FiMail, FiPhone, FiLock } from 'react-icons/fi'
import { toast } from 'react-hot-toast'

const Profile = () => {
  const { user, updateUser } = useAuthStore()
  const [isEditing, setIsEditing] = useState(false)
  const [isChangingPassword, setIsChangingPassword] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      first_name: user?.first_name,
      last_name: user?.last_name,
      email: user?.email,
      phone: user?.phone,
    },
  })

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    watch,
    reset: resetPasswordForm,
    formState: { errors: passwordErrors },
  } = useForm()

  const newPassword = watch('new_password')

  const onSubmitProfile = async (data) => {
    try {
      // TODO: Appel API pour mettre à jour le profil
      updateUser(data)
      toast.success('Profil mis à jour avec succès')
      setIsEditing(false)
    } catch (error) {
      toast.error('Erreur lors de la mise à jour')
    }
  }

  const onSubmitPassword = async (data) => {
    try {
      // TODO: Appel API pour changer le mot de passe
      toast.success('Mot de passe modifié avec succès')
      setIsChangingPassword(false)
      resetPasswordForm()
    } catch (error) {
      toast.error('Erreur lors du changement de mot de passe')
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Mon profil</h1>
        <p className="mt-1 text-sm text-gray-500">
          Gérez vos informations personnelles
        </p>
      </div>

      {/* Profile Info */}
      <div className="card">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-900">
            Informations personnelles
          </h2>
          <button
            onClick={() => setIsEditing(!isEditing)}
            className="btn btn-secondary"
          >
            {isEditing ? 'Annuler' : 'Modifier'}
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmitProfile)} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* First Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Prénom
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FiUser className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  {...register('first_name', { required: 'Prénom requis' })}
                  disabled={!isEditing}
                  className="input pl-10"
                />
              </div>
              {errors.first_name && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.first_name.message}
                </p>
              )}
            </div>

            {/* Last Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nom
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FiUser className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  {...register('last_name', { required: 'Nom requis' })}
                  disabled={!isEditing}
                  className="input pl-10"
                />
              </div>
              {errors.last_name && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.last_name.message}
                </p>
              )}
            </div>
          </div>

          {/* Email */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <FiMail className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="email"
                {...register('email', {
                  required: 'Email requis',
                  pattern: {
                    value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                    message: 'Email invalide',
                  },
                })}
                disabled={!isEditing}
                className="input pl-10"
              />
            </div>
            {errors.email && (
              <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
            )}
          </div>

          {/* Phone */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Téléphone
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <FiPhone className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="tel"
                {...register('phone')}
                disabled={!isEditing}
                className="input pl-10"
              />
            </div>
          </div>

          {/* Role Badge */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Rôle
            </label>
            <div className="inline-flex items-center px-3 py-2 rounded-lg bg-primary-50 text-primary-700 font-medium">
              {user?.role === 'doctor' && 'Médecin'}
              {user?.role === 'nurse' && 'Infirmier(ère)'}
              {user?.role === 'pharmacist' && 'Pharmacien(ne)'}
              {user?.role === 'patient' && 'Patient'}
              {user?.role === 'admin' && 'Administrateur'}
            </div>
          </div>

          {isEditing && (
            <button type="submit" className="btn btn-primary">
              Enregistrer les modifications
            </button>
          )}
        </form>
      </div>

      {/* Change Password */}
      <div className="card">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-900">
            Changer le mot de passe
          </h2>
          {!isChangingPassword && (
            <button
              onClick={() => setIsChangingPassword(true)}
              className="btn btn-secondary"
            >
              Modifier
            </button>
          )}
        </div>

        {isChangingPassword ? (
          <form onSubmit={handlePasswordSubmit(onSubmitPassword)} className="space-y-4">
            {/* Current Password */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Mot de passe actuel
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FiLock className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="password"
                  {...registerPassword('current_password', {
                    required: 'Mot de passe actuel requis',
                  })}
                  className="input pl-10"
                />
              </div>
              {passwordErrors.current_password && (
                <p className="mt-1 text-sm text-red-600">
                  {passwordErrors.current_password.message}
                </p>
              )}
            </div>

            {/* New Password */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nouveau mot de passe
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FiLock className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="password"
                  {...registerPassword('new_password', {
                    required: 'Nouveau mot de passe requis',
                    minLength: {
                      value: 6,
                      message: 'Minimum 6 caractères',
                    },
                  })}
                  className="input pl-10"
                />
              </div>
              {passwordErrors.new_password && (
                <p className="mt-1 text-sm text-red-600">
                  {passwordErrors.new_password.message}
                </p>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Confirmer le mot de passe
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FiLock className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="password"
                  {...registerPassword('confirm_password', {
                    required: 'Confirmation requise',
                    validate: (value) =>
                      value === newPassword ||
                      'Les mots de passe ne correspondent pas',
                  })}
                  className="input pl-10"
                />
              </div>
              {passwordErrors.confirm_password && (
                <p className="mt-1 text-sm text-red-600">
                  {passwordErrors.confirm_password.message}
                </p>
              )}
            </div>

            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => {
                  setIsChangingPassword(false)
                  resetPasswordForm()
                }}
                className="btn btn-secondary flex-1"
              >
                Annuler
              </button>
              <button type="submit" className="btn btn-primary flex-1">
                Changer le mot de passe
              </button>
            </div>
          </form>
        ) : (
          <p className="text-sm text-gray-600">
            Pour des raisons de sécurité, nous vous recommandons de changer votre
            mot de passe régulièrement.
          </p>
        )}
      </div>
    </div>
  )
}

export default Profile