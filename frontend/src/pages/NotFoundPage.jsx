import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4">
        <h1 className="text-2xl font-semibold text-slate-900">Página não encontrada</h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          O endereço acessado não existe ou foi movido.
        </p>
        <Link
          to="/"
          className="inline-block px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:ring-offset-2"
        >
          Ir para o início
        </Link>
      </div>
    </div>
  )
}
