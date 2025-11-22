import { Link } from 'react-router-dom'
import { FiHome } from 'react-icons/fi'

const NotFound = () => {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="text-center">
        <h1 className="text-9xl font-bold text-primary-600">404</h1>
        <h2 className="mt-4 text-3xl font-bold text-gray-900">
          Page non trouvée
        </h2>
        <p className="mt-2 text-gray-600">
          Désolé, la page que vous recherchez n'existe pas.
        </p>
        <Link
          to="/dashboard"
          className="mt-6 inline-flex items-center gap-2 btn btn-primary"
        >
          <FiHome className="h-5 w-5" />
          Retour au tableau de bord
        </Link>
      </div>
    </div>
  )
}

export default NotFound