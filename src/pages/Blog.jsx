import { useState } from 'react'
import PublicTemplate from '../components/templates/PublicTemplate'
import Button from '../components/atoms/Button'

const ARTICULOS = [
  {
    id: 1,
    titulo: '5 Consejos para cuidar tu Bajo Eléctrico o Guitarra',
    fecha: '20 de Octubre, 2026',
    categoria: 'Mantenimiento',
    autor: 'Equipo Sonido Vivo',
    lectura: '4 min de lectura',
    resumen:
      'Mantener la madera limpia y ajustar las cuerdas adecuadamente prolonga la vida útil y el tono original de tu instrumento.',
    parrafos: [
      'El cuidado continuo de tu instrumento es esencial para conservar su afinación, comodidad al tocar y valor a lo largo del tiempo. Después de cada ensayo o presentación, pasa un paño de microfibra seco por las cuerdas y el cuerpo para retirar el sudor y evitar la corrosión prematura.',
      'Recuerda calibrar la octavación y la altura de las cuerdas al menos una vez al año, especialmente si cambias el calibre o notas trasteos en el mástil. Asimismo, hidrata el diapasón de palisandro o ébano con aceite de limón específico cada par de cambios de cuerdas.',
      'Por último, guarda siempre tu bajo o guitarra dentro de una funda acolchada o estuche rígido lejos de ventanas o fuentes de calor directo, ya que los cambios bruscos de temperatura y humedad pueden deformar la madera del mástil.'
    ]
  },
  {
    id: 2,
    titulo: 'Cómo elegir el Amplificador adecuado para tus Ensayos',
    fecha: '15 de Octubre, 2026',
    categoria: 'Equipamiento',
    autor: 'Equipo Sonido Vivo',
    lectura: '5 min de lectura',
    resumen:
      'Aprende las diferencias entre amplificadores a transistores, valvulares y de modelado digital según el espacio donde toques.',
    parrafos: [
      'Elegir el amplificador correcto depende principalmente del lugar donde ensayas y del estilo musical que interpretas. Para practicar en casa o en habitaciones pequeñas, un combo de 15W a 30W a transistores o de modelado digital entrega excelente definición a volúmenes controlados.',
      'Si ensayas junto a una batería acústica en sala, necesitarás mayor proyección: en guitarra suele recomendarse partir desde los 40W-50W en estado sólido o 15W-30W valvulares, mientras que para bajo eléctrico lo ideal es contar con al menos 100W y un parlante de 12 o 15 pulgadas para mantener los graves limpios.',
      'Antes de decidirte, revisa también las conexiones disponibles: una salida de audífonos para practicar de noche, entrada auxiliar para pistas de acompañamiento y salida directa (DI) te darán mucha versatilidad tanto en ensayo como en vivo.'
    ]
  }
]

function Blog() {
  const [postSeleccionado, setPostSeleccionado] = useState(null)

  const seleccionarPost = (post) => {
    setPostSeleccionado(post)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <PublicTemplate>
      <section className="container my-5 py-4">
        <div className="text-center mb-5">
          <h1 className="fw-bold mb-2">Blog de Sonido Vivo</h1>
          <p className="text-muted">
            Guías prácticas, consejos de mantenimiento y recomendaciones para músicos.
          </p>
        </div>

        {postSeleccionado ? (
          <div className="row justify-content-center">
            <div className="col-12 col-lg-8">
              <article className="border p-4 p-md-5 rounded-3 shadow-sm bg-white">
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                  <Button
                    className="btn btn-outline-secondary btn-sm"
                    onClick={() => seleccionarPost(null)}
                  >
                    &larr; Volver al blog
                  </Button>
                  <span className="badge bg-primary">{postSeleccionado.categoria}</span>
                </div>

                <h2 className="fw-bold mb-2">{postSeleccionado.titulo}</h2>
                <p className="text-muted small mb-4">
                  Por {postSeleccionado.autor} · {postSeleccionado.fecha} · {postSeleccionado.lectura}
                </p>

                <hr />

                <div className="mt-4">
                  {postSeleccionado.parrafos.map((parrafo, index) => (
                    <p key={index} className="fs-6 text-dark mb-3" style={{ lineHeight: '1.8' }}>
                      {parrafo}
                    </p>
                  ))}
                </div>

                <hr className="my-4" />

                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                  <Button
                    className="btn btn-outline-primary btn-sm"
                    onClick={() => seleccionarPost(null)}
                  >
                    Ver todas las publicaciones
                  </Button>
                  {ARTICULOS.filter((item) => item.id !== postSeleccionado.id).map((otro) => (
                    <Button
                      key={otro.id}
                      className="btn btn-link btn-sm text-decoration-none"
                      onClick={() => seleccionarPost(otro)}
                    >
                      Siguiente: {otro.titulo} &rarr;
                    </Button>
                  ))}
                </div>
              </article>
            </div>
          </div>
        ) : (
          <div className="row justify-content-center g-4">
            {ARTICULOS.map((post) => (
              <div key={post.id} className="col-12 col-md-6">
                <div className="card h-100 shadow-sm border-0 bg-light">
                  <div className="card-body d-flex flex-column p-4">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="badge bg-primary">{post.categoria}</span>
                      <span className="text-muted small">{post.lectura}</span>
                    </div>
                    <h2 className="h5 card-title fw-bold">{post.titulo}</h2>
                    <p className="text-muted small">{post.fecha}</p>
                    <p className="card-text text-secondary flex-grow-1">{post.resumen}</p>
                    <Button
                      className="btn btn-primary align-self-start mt-3"
                      onClick={() => seleccionarPost(post)}
                    >
                      Leer artículo completo
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </PublicTemplate>
  )
}

export default Blog