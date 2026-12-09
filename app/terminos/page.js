import Link from 'next/link';
import { SITE_EMAILS } from '../../lib/constants';

export const metadata = {
  title: 'Términos y Condiciones | Orza Guide',
  description:
    'Consulta los Términos y Condiciones de uso de Orza Guide, la guía independiente de estudios boutique de fitness en la Ciudad de México.',
};

export default function TermsPage() {
  return (
    <main className="max-w-3xl mx-auto px-5 sm:px-6 pt-8 pb-12 space-y-8">
      <div className="space-y-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy/65 hover:text-coral transition"
        >
          ← Volver a Orza Guide
        </Link>

        <header className="space-y-2 border-b border-navy/10 pb-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-coral">
            Legal · Orza Guide
          </p>
          <h1
            className="text-3xl sm:text-4xl font-semibold text-navy leading-tight"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            Términos y Condiciones
          </h1>
          <p className="text-xs text-navy/55">
            Última actualización: diciembre de 2026
          </p>
        </header>
      </div>

      <article className="bg-white rounded-2xl border border-navy/10 shadow-sm p-6 sm:p-8 space-y-7 text-sm text-navy/80 leading-relaxed">
        <section className="space-y-2">
          <h2
            className="text-xl sm:text-2xl font-semibold text-navy"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            1. Naturaleza del servicio
          </h2>
          <p>
            <strong>Orza Guide</strong> (disponible en{' '}
            <span className="font-medium text-navy">orzaguide.com</span>) es una
            guía digital independiente de descubrimiento, reseñas y seguimiento
            personal de estudios boutique de fitness en la Ciudad de México. Orza
            Guide <strong>no</strong> vende clases, <strong>no</strong> gestiona
            reservaciones ni actúa como intermediario comercial entre los
            usuarios y los estudios listados.
          </p>
        </section>

        <section className="space-y-2">
          <h2
            className="text-xl sm:text-2xl font-semibold text-navy"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            2. Información de estudios y promociones
          </h2>
          <p>
            Toda la información publicada sobre ubicaciones, disciplinas,
            horarios, amenidades, membresías aceptadas (como Wellhub, TotalPass
            o Fitpass), tarifas de clase suelta y promociones tiene fines
            estrictamente informativos y puede cambiar sin previo aviso por
            decisión exclusiva de cada estudio o proveedor de membresías. Te
            recomendamos confirmar siempre la disponibilidad y condiciones
            vigentes directamente con el estudio antes de asistir.
          </p>
        </section>

        <section className="space-y-2">
          <h2
            className="text-xl sm:text-2xl font-semibold text-navy"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            3. Reseñas y conducta de la comunidad
          </h2>
          <p>
            Al publicar reseñas, calificaciones o comentarios en Orza Guide, te
            comprometes a compartir únicamente experiencias reales, honestas y
            respetuosas. Orza Guide se reserva el derecho de moderar, editar o
            eliminar cualquier contenido que incluya lenguaje ofensivo,
            difamación, acoso, spam, reseñas falsas o posibles conflictos de
            interés, así como de suspender o cancelar cuentas que incumplan
            estas reglas de convivencia.
          </p>
        </section>

        <section className="space-y-2">
          <h2
            className="text-xl sm:text-2xl font-semibold text-navy"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            4. Propiedad intelectual
          </h2>
          <p>
            El diseño, código fuente, interfaz, marca, identidad visual y
            contenido editorial original pertenecen a <strong>Orza Guide</strong>{' '}
            y están protegidos por la legislación aplicable. Las marcas,
            nombres comerciales y logotipos de los estudios mostrados en la
            plataforma pertenecen a sus respectivos propietarios y se exhiben
            únicamente con fines informativos y de referencia dentro de la guía.
          </p>
        </section>

        <section className="space-y-2">
          <h2
            className="text-xl sm:text-2xl font-semibold text-navy"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            5. Limitación de responsabilidad
          </h2>
          <p>
            La asistencia y participación en clases o actividades físicas en los
            estudios listados se realiza bajo tu propia responsabilidad y
            directamente con el establecimiento correspondiente. Orza Guide no
            asume responsabilidad alguna por la calidad del servicio, lesiones,
            cancelaciones, cambios de horario, políticas internas o incidentes
            ocurridos en los estudios que aparecen en la plataforma.
          </p>
        </section>

        <section className="space-y-2.5">
          <h2
            className="text-xl sm:text-2xl font-semibold text-navy"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            6. Contacto y reclamaciones
          </h2>
          <p>
            Para brindarte atención directa según tu consulta, utiliza el canal
            correspondiente:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Representantes de estudios</strong> (actualizar
              información, reclamar perfiles, promociones o alianzas):{' '}
              <a
                href={`mailto:${SITE_EMAILS.studios}`}
                className="font-semibold text-coral hover:underline"
              >
                {SITE_EMAILS.studios}
              </a>
            </li>
            <li>
              <strong>Privacidad y datos personales</strong> (Derechos ARCO y
              eliminación de cuenta):{' '}
              <a
                href={`mailto:${SITE_EMAILS.privacy}`}
                className="font-semibold text-coral hover:underline"
              >
                {SITE_EMAILS.privacy}
              </a>
            </li>
            <li>
              <strong>Dudas generales y soporte de usuarios:</strong>{' '}
              <a
                href={`mailto:${SITE_EMAILS.general}`}
                className="font-semibold text-coral hover:underline"
              >
                {SITE_EMAILS.general}
              </a>
            </li>
          </ul>
        </section>
      </article>
    </main>
  );
}
