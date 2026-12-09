import Link from 'next/link';
import { SITE_EMAILS } from '../../lib/constants';

export const metadata = {
  title: 'Aviso de Privacidad | Orza Guide',
  description:
    'Conoce cómo Orza Guide recopila, utiliza y protege tus datos personales, el uso de ubicación para check-ins y cómo ejercer tus Derechos ARCO.',
};

export default function PrivacyPolicyPage() {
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
            Aviso de Privacidad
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
            1. Responsable del tratamiento de datos
          </h2>
          <p>
            <strong>Orza Guide</strong> (disponible en{' '}
            <span className="font-medium text-navy">orzaguide.com</span>) es
            responsable del uso, tratamiento y protección de los datos personales
            que compartes al utilizar nuestra plataforma. Para cualquier duda o
            solicitud relacionada con tu privacidad, puedes escribirnos
            directamente a{' '}
            <a
              href={`mailto:${SITE_EMAILS.privacy}`}
              className="font-semibold text-coral hover:underline"
            >
              {SITE_EMAILS.privacy}
            </a>
            .
          </p>
        </section>

        <section className="space-y-2.5">
          <h2
            className="text-xl sm:text-2xl font-semibold text-navy"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            2. Datos personales que recopilamos
          </h2>
          <p>
            Para ofrecerte las funcionalidades de Orza Guide podemos recopilar
            las siguientes categorías de información:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Datos de cuenta:</strong> dirección de correo electrónico,
              nombre de usuario o apodo y fotografía de perfil opcional.
            </li>
            <li>
              <strong>Contenido generado por el usuario:</strong> reseñas,
              calificaciones de estudios y coaches, selección de Top 4 y
              registros de visitas en tu Passport.
            </li>
            <li>
              <strong>Ubicación geográfica opcional:</strong> únicamente se
              solicita de forma puntual en el momento en que realizas un
              check-in en un estudio para verificar proximidad física. Orza
              Guide <strong>no</strong> rastrea ni almacena tu ubicación en
              segundo plano.
            </li>
            <li>
              <strong>Cookies esenciales de sesión:</strong> necesarias para
              mantener tu sesión iniciada y guardar tus preferencias básicas de
              navegación (como el idioma seleccionado).
            </li>
          </ul>
        </section>

        <section className="space-y-2.5">
          <h2
            className="text-xl sm:text-2xl font-semibold text-navy"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            3. Finalidad del uso de tus datos
          </h2>
          <p>Utilizamos tu información personal exclusivamente para:</p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>Crear, administrar y autenticar tu cuenta en la plataforma.</li>
            <li>
              Mostrar tus reseñas, calificaciones y actividad pública dentro de
              la comunidad de Orza Guide.
            </li>
            <li>
              Validar tus check-ins del Passport y llevar el seguimiento
              personal de tus visitas.
            </li>
            <li>
              Mejorar el funcionamiento, seguridad y experiencia de uso de la
              plataforma, así como brindarte soporte cuando lo solicites.
            </li>
          </ul>
          <p className="font-medium text-navy bg-cream/70 border border-navy/10 rounded-xl p-3.5">
            Orza Guide no vende, alquila ni comercializa tus datos personales a
            terceros bajo ninguna circunstancia.
          </p>
        </section>

        <section className="space-y-2">
          <h2
            className="text-xl sm:text-2xl font-semibold text-navy"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            4. Almacenamiento y seguridad
          </h2>
          <p>
            Tus datos se almacenan y procesan en infraestructura en la nube con
            cifrado en tránsito y en reposo, además de controles estrictos de
            acceso a nivel de base de datos y red a través de proveedores
            especializados como <strong>Supabase</strong> y{' '}
            <strong>Cloudflare</strong>. Implementamos medidas técnicas y
            administrativas razonables para proteger tu información contra
            acceso no autorizado, pérdida o alteración.
          </p>
        </section>

        <section className="space-y-2">
          <h2
            className="text-xl sm:text-2xl font-semibold text-navy"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            5. Derechos ARCO y eliminación de cuenta
          </h2>
          <p>
            En cualquier momento tienes derecho a <strong>Acceder</strong> a los
            datos personales que tenemos sobre ti, <strong>Rectificarlos</strong>{' '}
            si son inexactos o incompletos, <strong>Cancelarlos</strong> cuando
            consideres que ya no son necesarios, u <strong>Oponerte</strong> a su
            tratamiento (Derechos ARCO), así como solicitar la eliminación
            definitiva de tu cuenta y datos asociados.
          </p>
          <p>
            Para ejercer cualquiera de estos derechos, envía una solicitud desde
            el correo electrónico registrado en tu cuenta a{' '}
            <a
              href={`mailto:${SITE_EMAILS.privacy}`}
              className="font-semibold text-coral hover:underline"
            >
              {SITE_EMAILS.privacy}
            </a>{' '}
            indicando el derecho que deseas ejercer o la solicitud de baja
            definitiva.
          </p>
        </section>

        <section className="space-y-2">
          <h2
            className="text-xl sm:text-2xl font-semibold text-navy"
            style={{ fontFamily: 'var(--font-serif), serif' }}
          >
            6. Cambios al Aviso de Privacidad
          </h2>
          <p>
            Orza Guide puede actualizar este Aviso de Privacidad para reflejar
            cambios legales, técnicos u operativos en la plataforma. Cualquier
            modificación será publicada en esta misma página indicando la nueva
            fecha de última actualización.
          </p>
        </section>
      </article>
    </main>
  );
}
