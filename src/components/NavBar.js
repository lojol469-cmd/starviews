import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FaHome, FaUpload, FaComments, FaBars, FaTimes } from 'react-icons/fa';

const NavBar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  // Fonction pour ouvrir/fermer la barre de navigation
  const toggleNav = () => {
    setIsOpen(!isOpen);
  };

  // Fermer le menu lors du changement de route
  useEffect(() => {
    setIsOpen(false);
  }, [location]);

  // Détecter le scroll pour effet de transparence (desktop)
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Vérifier si un lien est actif
  const isActive = (path) => location.pathname === path;

  return (
    <>
      {/* Bouton hamburger (visible uniquement sur mobile) */}
      <button
        onClick={toggleNav}
        className={`fixed bottom-6 right-6 bg-gradient-to-br from-red-600 to-red-700 text-white p-4 rounded-full z-50 shadow-2xl md:hidden transform transition-all duration-300 hover:scale-110 hover:shadow-red-500/50 active:scale-95 ${
          isOpen ? 'rotate-90' : 'rotate-0'
        }`}
        aria-label="Toggle Navigation"
        aria-expanded={isOpen}
      >
        {isOpen ? (
          <FaTimes className="text-2xl animate-spin-in" />
        ) : (
          <FaBars className="text-2xl animate-pulse-subtle" />
        )}
      </button>

      {/* Overlay pour mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden animate-fade-in"
          onClick={toggleNav}
          aria-hidden="true"
        />
      )}

      {/* Barre de navigation */}
      <nav
        className={`fixed bottom-0 left-0 w-full bg-gradient-to-r from-red-600 via-red-700 to-red-600 text-white shadow-2xl z-40 transform transition-all duration-500 ease-out
          ${isOpen ? 'translate-y-0' : 'translate-y-full'}
          md:fixed md:top-0 md:left-0 md:translate-y-0 md:w-20 lg:w-24 md:h-full md:bg-gradient-to-b md:from-red-600 md:via-red-700 md:to-red-800
          ${scrolled ? 'md:bg-opacity-95 md:backdrop-blur-lg' : 'md:bg-opacity-100'}`}
        role="navigation"
        aria-label="Main Navigation"
      >
        <div className="flex justify-around items-center p-4 md:flex-col md:h-full md:justify-center md:gap-8 lg:gap-12">
          {/* Home Link */}
          <Link
            to="/"
            className={`group flex flex-col items-center justify-center gap-2 px-4 py-2 rounded-xl transition-all duration-300 transform hover:scale-110 hover:-translate-y-1 md:hover:translate-x-2 md:hover:translate-y-0
              ${isActive('/') 
                ? 'bg-white/20 text-yellow-300 shadow-lg scale-105' 
                : 'hover:bg-white/10 hover:text-yellow-300'
              }`}
            aria-label="Home"
            aria-current={isActive('/') ? 'page' : undefined}
          >
            <FaHome className={`text-3xl md:text-4xl transition-all duration-300 ${
              isActive('/') ? 'animate-bounce-subtle' : 'group-hover:animate-shake'
            }`} />
            <span className="text-xs md:text-sm font-semibold tracking-wide">Home</span>
            {isActive('/') && (
              <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-2 h-2 bg-yellow-300 rounded-full animate-pulse md:hidden" />
            )}
          </Link>

          {/* Upload Video Link */}
          <Link
            to="/upload"
            className={`group flex flex-col items-center justify-center gap-2 px-4 py-2 rounded-xl transition-all duration-300 transform hover:scale-110 hover:-translate-y-1 md:hover:translate-x-2 md:hover:translate-y-0
              ${isActive('/upload') 
                ? 'bg-white/20 text-yellow-300 shadow-lg scale-105' 
                : 'hover:bg-white/10 hover:text-yellow-300'
              }`}
            aria-label="Upload Video"
            aria-current={isActive('/upload') ? 'page' : undefined}
          >
            <FaUpload className={`text-3xl md:text-4xl transition-all duration-300 ${
              isActive('/upload') ? 'animate-bounce-subtle' : 'group-hover:animate-shake'
            }`} />
            <span className="text-xs md:text-sm font-semibold tracking-wide">Upload</span>
            {isActive('/upload') && (
              <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-2 h-2 bg-yellow-300 rounded-full animate-pulse md:hidden" />
            )}
          </Link>

          {/* Chat Link */}
          <Link
            to="/chat"
            className={`group flex flex-col items-center justify-center gap-2 px-4 py-2 rounded-xl transition-all duration-300 transform hover:scale-110 hover:-translate-y-1 md:hover:translate-x-2 md:hover:translate-y-0
              ${isActive('/chat') 
                ? 'bg-white/20 text-yellow-300 shadow-lg scale-105' 
                : 'hover:bg-white/10 hover:text-yellow-300'
              }`}
            aria-label="Chat"
            aria-current={isActive('/chat') ? 'page' : undefined}
          >
            <FaComments className={`text-3xl md:text-4xl transition-all duration-300 ${
              isActive('/chat') ? 'animate-bounce-subtle' : 'group-hover:animate-shake'
            }`} />
            <span className="text-xs md:text-sm font-semibold tracking-wide">Chat</span>
            {isActive('/chat') && (
              <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-2 h-2 bg-yellow-300 rounded-full animate-pulse md:hidden" />
            )}
          </Link>
        </div>

        {/* Indicateur de page active sur desktop (barre latérale) */}
        <div className="hidden md:block absolute left-0 top-1/2 transform -translate-y-1/2 w-1 h-16 bg-yellow-300 rounded-r-full transition-all duration-500"
          style={{
            transform: `translateY(${
              isActive('/') ? '-100px' : isActive('/upload') ? '-50%' : '50px'
            })`
          }}
        />
      </nav>

      {/* Espace réservé pour ne pas cacher le contenu */}
      <div className="h-20 md:hidden" aria-hidden="true" />
      <div className="hidden md:block md:w-20 lg:w-24" aria-hidden="true" />

      {/* Styles CSS personnalisés */}
      <style jsx>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0) rotate(0deg); }
          25% { transform: translateX(-3px) rotate(-2deg); }
          50% { transform: translateX(3px) rotate(2deg); }
          75% { transform: translateX(-3px) rotate(-2deg); }
        }

        @keyframes bounce-subtle {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-5px); }
        }

        @keyframes pulse-subtle {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.7; }
        }

        @keyframes fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes spin-in {
          from { transform: rotate(-180deg); }
          to { transform: rotate(0deg); }
        }

        .animate-shake {
          animation: shake 0.5s ease-in-out;
        }

        .animate-bounce-subtle {
          animation: bounce-subtle 2s ease-in-out infinite;
        }

        .animate-pulse-subtle {
          animation: pulse-subtle 2s ease-in-out infinite;
        }

        .animate-fade-in {
          animation: fade-in 0.3s ease-out;
        }

        .animate-spin-in {
          animation: spin-in 0.3s ease-out;
        }

        /* Effet de lueur au survol */
        .group:hover {
          filter: drop-shadow(0 0 8px rgba(253, 224, 71, 0.5));
        }

        /* Scroll smooth pour les transitions */
        * {
          scroll-behavior: smooth;
        }
      `}</style>
    </>
  );
};

export default NavBar;