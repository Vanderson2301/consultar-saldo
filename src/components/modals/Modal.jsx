import React from 'react';
import { XMarkIcon } from '@heroicons/react/24/outline';

function Modal({ children, onClose }) {
  return (
    // Fundo escuro
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60"
      onClick={onClose} // Fecha ao clicar fora
    >
      {/* Caixa do Modal */}
      <div 
        className="relative z-10 w-full max-w-md p-6 bg-white rounded-2xl shadow-xl"
        onClick={(e) => e.stopPropagation()} // Impede de fechar ao clicar dentro
      >
        {/* Botão de Fechar (X) */}
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
        >
          <XMarkIcon className="h-6 w-6" />
        </button>
        {children}
      </div>
    </div>
  );
}

export default Modal;