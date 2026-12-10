'use client';

export default function PassportTierIcon({
  tierId,
  className = 'w-4 h-4',
}) {
  switch (tierId) {
    case 'copper':
      // Punto sólido pequeño
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <circle cx="12" cy="12" r="3.4" fill="currentColor" />
        </svg>
      );

    case 'bronze':
      // Círculo con anillo/halo fino
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <circle cx="12" cy="12" r="2.6" fill="currentColor" />
          <circle
            cx="12"
            cy="12"
            r="6.8"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </svg>
      );

    case 'silver':
      // Rombo minimalista
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <path d="M12 4.5L19.5 12L12 19.5L4.5 12L12 4.5Z" fill="currentColor" />
        </svg>
      );

    case 'gold':
      // Destello / estrella de 4 puntas
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <path
            d="M12 3.2C12.75 8.6 15.4 11.25 20.8 12C15.4 12.75 12.75 15.4 12 20.8C11.25 15.4 8.6 12.75 3.2 12C8.6 11.25 11.25 8.6 12 3.2Z"
            fill="currentColor"
          />
        </svg>
      );

    case 'platinum':
      // Destello de 4 puntas con doble trazo y brillo interno estilizado
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <path
            d="M12 2.8C12.75 8.35 15.65 11.25 21.2 12C15.65 12.75 12.75 15.65 12 21.2C11.25 15.65 8.35 12.75 2.8 12C8.35 11.25 11.25 8.35 12 2.8Z"
            stroke="currentColor"
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
          <path
            d="M12 7.4C12.45 10.1 13.9 11.55 16.6 12C13.9 12.45 12.45 13.9 12 16.6C11.55 13.9 10.1 12.45 7.4 12C10.1 11.55 11.55 10.1 12 7.4Z"
            fill="currentColor"
          />
        </svg>
      );

    case 'rhodium':
      // Estrella de 8 puntas fina estilo brújula / norte
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <path
            d="M12 2.4L13.65 9.8L21.6 12L13.65 14.2L12 21.6L10.35 14.2L2.4 12L10.35 9.8L12 2.4Z"
            fill="currentColor"
          />
          <path
            d="M6.1 6.1L10.5 10.5M17.9 6.1L13.5 10.5M17.9 17.9L13.5 13.5M6.1 17.9L10.5 13.5"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
        </svg>
      );

    default:
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <circle
            cx="12"
            cy="12"
            r="3"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </svg>
      );
  }
}
