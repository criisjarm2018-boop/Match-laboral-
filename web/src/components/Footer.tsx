import { Link } from 'react-router-dom';
import { Globe, MapPin, ShieldCheck } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-navy text-white">
      <div className="container-page py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4 lg:col-span-2">
            <BrandLogo variant="light" size="md" />
            <p className="max-w-md text-sm leading-relaxed text-white/75">
              El talento encuentra su oportunidad. Plataforma web de contratación laboral
              basada en coincidencias mutuas para todos los oficios y profesiones en Panamá.
            </p>
            <div className="flex flex-wrap gap-4 pt-1 text-xs text-white/70">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-electric-400" />
                Panamá
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Globe className="h-3.5 w-3.5 text-electric-400" />
                100% Web — Sin descargas
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-electric-400" />
                Chat privado solo con match
              </span>
            </div>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white/60">
              Plataforma
            </h3>
            <ul className="space-y-2.5 text-sm text-white/80">
              <li>
                <Link to="/vacantes" className="transition hover:text-electric-400">
                  Explorar vacantes
                </Link>
              </li>
              <li>
                <Link to="/acceso?modo=registro&rol=worker" className="transition hover:text-electric-400">
                  Busco empleo
                </Link>
              </li>
              <li>
                <Link to="/acceso?modo=registro&rol=employer" className="transition hover:text-electric-400">
                  Necesito contratar
                </Link>
              </li>
              <li>
                <a href="/#categorias" className="transition hover:text-electric-400">
                  Categorías de Panamá
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white/60">
              Acceso web
            </h3>
            <ul className="space-y-2.5 text-sm text-white/80">
              <li>
                <Link to="/acceso?modo=login" className="transition hover:text-electric-400">
                  Iniciar sesión
                </Link>
              </li>
              <li>
                <Link to="/panel" className="transition hover:text-electric-400">
                  Mi panel
                </Link>
              </li>
              <li className="text-white/55">match-laboral.web.app</li>
              <li className="text-white/55">match-laboral.firebaseapp.com</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 text-xs text-white/55 sm:flex-row sm:items-center">
          <p>© {year} Match Laboral. Gratuito durante la etapa de lanzamiento.</p>
          <p>Optimizado para navegadores en computadora, tableta y teléfono.</p>
        </div>
      </div>
    </footer>
  );
}
