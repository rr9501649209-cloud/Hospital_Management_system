import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AppLogo from './AppLogo';

/**
 * Top navigation for authenticated pages.
 */
const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <nav className="sticky top-0 z-40 border-b border-white/40 bg-white/85 text-slate-900 shadow-sm backdrop-blur-xl">
      <div className="container flex min-h-16 items-center justify-between gap-4 py-3">
        <div className="flex items-center gap-2">
          <AppLogo size="sm" showText={false} />
          <div>
            <span className="block text-lg font-bold leading-tight">MediCore Command</span>
            <span className="hidden text-xs font-semibold uppercase tracking-[0.16em] text-blue-600 sm:block">
              Hospital operations
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-5">
          {user ? (
            <>
              <div className="hidden flex-col items-end sm:flex">
                <p className="font-semibold text-slate-950">{user.name}</p>
                <p className="text-sm text-slate-500">{user.role}</p>
              </div>
              <button
                onClick={handleLogout}
                className="btn-secondary px-4 py-2 text-sm"
              >
                Logout
              </button>
            </>
          ) : null}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
