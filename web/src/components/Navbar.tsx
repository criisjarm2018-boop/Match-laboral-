import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { LogOut, Menu, User, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { BrandLogo } from './BrandLogo';

export function Navbar() {
  const { firebaseUser, account, signOut } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    setMenuOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition ${
      isActive ? 'text-electric' : 'text-navy/80 hover:text-electric'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-navy/10 bg-white/95 backdrop-blur-md">
      <div className="container-page flex h-20 items-center justify-between gap-4">
        <Link to="/" className="shrink-0" onClick={() => setMenuOpen(false)}>
          <BrandLogo variant="dark" size="md" />
        </Link>

        <nav className="hidden items-center gap-7 lg:flex" aria-label="Navegación principal">
          <NavLink to="/" end className={navLinkClass}>
            Inicio
          </NavLink>
          <NavLink to="/vacantes" className={navLinkClass}>
            Vacantes
          </NavLink>
          {firebaseUser && account?.role !== 'admin' && (
            <NavLink to="/descubrir" className={navLinkClass}>
              Descubrir
            </NavLink>
          )}
          {firebaseUser && account?.role === 'admin' && (
            <NavLink to="/admin" className={navLinkClass}>
              Admin
            </NavLink>
          )}
          {firebaseUser && (
            <NavLink to="/matches" className={navLinkClass}>
              Matches
            </NavLink>
          )}
          {!firebaseUser && (
            <>
              <a href="/#categorias" className="text-sm font-medium text-navy/80 transition hover:text-electric">
                Categorías
              </a>
              <a href="/#como-funciona" className="text-sm font-medium text-navy/80 transition hover:text-electric">
                Cómo funciona
              </a>
              <a href="/#ventajas" className="text-sm font-medium text-navy/80 transition hover:text-electric">
                Ventajas
              </a>
            </>
          )}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          {firebaseUser ? (
            <>
              <Link to="/panel" className="btn-outline px-4 py-2.5">
                <User className="h-4 w-4" />
                {account?.fullName?.split(' ')[0] ?? 'Mi panel'}
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-medium text-navy/70 transition hover:bg-navy-50 hover:text-navy"
              >
                <LogOut className="h-4 w-4" />
                Salir
              </button>
            </>
          ) : (
            <>
              <Link
                to="/acceso?modo=login"
                className="rounded-xl px-4 py-2.5 text-sm font-semibold text-navy transition hover:bg-navy-50 hover:text-electric"
              >
                Iniciar sesión
              </Link>
              <Link to="/acceso?modo=registro" className="btn-primary px-5 py-2.5">
                Crear cuenta gratis
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-navy/15 text-navy lg:hidden"
          aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-navy/10 bg-white px-4 pb-6 pt-4 lg:hidden">
          <nav className="flex flex-col gap-3" aria-label="Menú móvil">
            <Link
              to="/"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-navy hover:bg-navy-50"
            >
              Inicio
            </Link>
            <Link
              to="/vacantes"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-navy hover:bg-navy-50"
            >
              Vacantes
            </Link>
            {firebaseUser && account?.role !== 'admin' && (
              <Link
                to="/descubrir"
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-navy hover:bg-navy-50"
              >
                Descubrir
              </Link>
            )}
            {firebaseUser && account?.role === 'admin' && (
              <Link
                to="/admin"
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-navy hover:bg-navy-50"
              >
                Panel admin
              </Link>
            )}
            {firebaseUser && (
              <Link
                to="/matches"
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-navy hover:bg-navy-50"
              >
                Matches
              </Link>
            )}
            {!firebaseUser && (
              <>
                <a
                  href="/#categorias"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-navy hover:bg-navy-50"
                >
                  Categorías
                </a>
                <a
                  href="/#como-funciona"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-navy hover:bg-navy-50"
                >
                  Cómo funciona
                </a>
                <a
                  href="/#ventajas"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-navy hover:bg-navy-50"
                >
                  Ventajas
                </a>
              </>
            )}
            <div className="mt-2 flex flex-col gap-2.5 border-t border-navy/10 pt-4">
              {firebaseUser ? (
                <>
                  <Link
                    to="/panel"
                    onClick={() => setMenuOpen(false)}
                    className="btn-primary w-full"
                  >
                    <User className="h-4 w-4" />
                    Ir a mi panel
                  </Link>
                  <button type="button" onClick={handleSignOut} className="btn-outline w-full">
                    <LogOut className="h-4 w-4" />
                    Cerrar sesión
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/acceso?modo=login"
                    onClick={() => setMenuOpen(false)}
                    className="btn-outline w-full"
                  >
                    Iniciar sesión
                  </Link>
                  <Link
                    to="/acceso?modo=registro"
                    onClick={() => setMenuOpen(false)}
                    className="btn-primary w-full"
                  >
                    Crear cuenta gratis
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
