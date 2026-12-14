import { useState } from 'react'
import PublicTemplate from '../components/templates/PublicTemplate'

function Contacto() {
  const [formData, setFormData] = useState({
    nombre: '',
    email: '',
    asunto: '',
    mensaje: ''
  })

  const [enviado, setEnviado] = useState(false)
  const [error, setError] = useState('')

  const handleChange = e => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleSubmit = e => {
    e.preventDefault()

    if (!formData.nombre.trim() || !formData.email.trim() || !formData.mensaje.trim()) {
      setError('Por favor completa los campos obligatorios: Nombre, Correo y Mensaje.')
      return
    }

    setError('')
    setEnviado(true)
    setFormData({
      nombre: '',
      email: '',
      asunto: '',
      mensaje: ''
    })
  }

  return (
    <PublicTemplate>
      <div className="container py-5">
        <div className="text-center mb-5">
          <h1 className="fw-bold">Contacto</h1>
          <p className="text-muted mb-0">
            ¿Tienes dudas sobre instrumentos, stock o pedidos? Escríbenos o visítanos en nuestras sedes.
          </p>
        </div>

        <div className="row g-4 mb-5">
          <div className="col-lg-6">
            <div className="card shadow-sm border-0 h-100">
              <div className="card-body p-4">
                <h2 className="h4 fw-bold mb-3">Envíanos un mensaje</h2>

                {enviado && (
                  <div className="alert alert-success" role="alert">
                    ¡Mensaje enviado! Nuestro equipo de Sonido Vivo te responderá a la brevedad.
                  </div>
                )}

                {error && (
                  <div className="alert alert-danger" role="alert">
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} noValidate>
                  <div className="mb-3">
                    <label htmlFor="nombre" className="form-label fw-semibold">
                      Nombre completo *
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      id="nombre"
                      name="nombre"
                      placeholder="Ej: Juan Pérez"
                      value={formData.nombre}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="mb-3">
                    <label htmlFor="email" className="form-label fw-semibold">
                      Correo electrónico *
                    </label>
                    <input
                      type="email"
                      className="form-control"
                      id="email"
                      name="email"
                      placeholder="correo@ejemplo.com"
                      value={formData.email}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="mb-3">
                    <label htmlFor="asunto" className="form-label fw-semibold">
                      Asunto
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      id="asunto"
                      name="asunto"
                      placeholder="Consulta de instrumento, despacho, garantía..."
                      value={formData.asunto}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="mb-4">
                    <label htmlFor="mensaje" className="form-label fw-semibold">
                      Mensaje *
                    </label>
                    <textarea
                      className="form-control"
                      id="mensaje"
                      name="mensaje"
                      rows="4"
                      placeholder="Escribe aquí tu consulta..."
                      value={formData.mensaje}
                      onChange={handleChange}
                    />
                  </div>

                  <button type="submit" className="btn btn-primary w-100 py-2 fw-semibold">
                    Enviar mensaje
                  </button>
                </form>
              </div>
            </div>
          </div>

          <div className="col-lg-6">
            <div className="card shadow-sm border-0 h-100">
              <div className="card-body p-4">
                <h2 className="h4 fw-bold mb-3">Canales de atención</h2>
                <p className="text-muted">
                  Atendemos consultas sobre guitarras, bajos, teclados, baterías, audio en vivo y
                  estado de órdenes.
                </p>

                <ul className="list-group list-group-flush mb-4">
                  <li className="list-group-item px-0">
                    <strong>Correo:</strong> contacto@sonidovivo.cl
                  </li>
                  <li className="list-group-item px-0">
                    <strong>Teléfono / WhatsApp:</strong> +56 9 5555 0192
                  </li>
                  <li className="list-group-item px-0">
                    <strong>Horario de atención:</strong> Lunes a Sábado de 10:00 a 19:30 hrs
                  </li>
                </ul>

                <div className="p-3 bg-light rounded">
                  <h3 className="h6 fw-bold mb-1">Retiro en tienda y despachos</h3>
                  <p className="small text-muted mb-0">
                    Todos los instrumentos pasan por revisión previa antes de despacho o retiro
                    presencial.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="row g-4">
          <div className="col-md-6">
            <div className="card shadow-sm border-0 h-100">
              <div className="card-body p-4">
                <h2 className="h5 fw-bold mb-2">Sucursal Santiago Centro</h2>
                <p className="text-muted small mb-3">
                  Av. Libertador Bernardo O&apos;Higgins 1450, Santiago
                </p>
                <div className="ratio ratio-16x9 mb-3 rounded overflow-hidden border">
                  <iframe
                    title="Mapa Sucursal Santiago Centro"
                    src="https://www.openstreetmap.org/export/embed.html?bbox=-70.6650%2C-33.4520%2C-70.6480%2C-33.4400&layer=mapnik&marker=-33.4460%2C-70.6565"
                    loading="lazy"
                  />
                </div>
                <p className="mb-2 text-muted">
                  <strong>Cómo llegar:</strong> Cercano a Metro Los Héroes y Alameda
                </p>
                <a
                  href="https://www.openstreetmap.org/?mlat=-33.4460&mlon=-70.6565#map=16/-33.4460/-70.6565"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline-secondary btn-sm"
                >
                  Abrir mapa ampliado
                </a>
              </div>
            </div>
          </div>

          <div className="col-md-6">
            <div className="card shadow-sm border-0 h-100">
              <div className="card-body p-4">
                <h2 className="h5 fw-bold mb-2">Punto de Retiro Viña del Mar</h2>
                <p className="text-muted small mb-3">
                  Calle Valparaíso 680, Viña del Mar, Región de Valparaíso
                </p>
                <div className="ratio ratio-16x9 mb-3 rounded overflow-hidden border">
                  <iframe
                    title="Mapa Punto de Retiro Viña del Mar"
                    src="https://www.openstreetmap.org/export/embed.html?bbox=-71.5600%2C-33.0310%2C-71.5430%2C-33.0190&layer=mapnik&marker=-33.0253%2C-71.5518"
                    loading="lazy"
                  />
                </div>
                <p className="mb-2 text-muted">
                  <strong>Cómo llegar:</strong> Cercano a Estación Viña del Mar y Plaza Sucre
                </p>
                <a
                  href="https://www.openstreetmap.org/?mlat=-33.0253&mlon=-71.5518#map=16/-33.0253/-71.5518"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline-secondary btn-sm"
                >
                  Abrir mapa ampliado
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PublicTemplate>
  )
}

export default Contacto