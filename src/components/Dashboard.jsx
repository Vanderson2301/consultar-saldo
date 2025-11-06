import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

// 1. Importe o hook do Contexto
import { useAuth } from '../context/AuthContext';

// Importar Ícones
import {
  EyeIcon, EyeSlashIcon, ArrowUpCircleIcon,
  ArrowDownCircleIcon, ClipboardDocumentListIcon
} from '@heroicons/react/24/outline';
import { FaPix } from "react-icons/fa6";

// Importar os Modais (assumindo que estão em src/components/modals/)
import DepositModal from './modals/DepositModal';
import SaqueModal from './modals/SaqueModal';
import PixModal from './modals/PixModal';
import TransactionsModal from './modals/TransactionsModal';

function Dashboard() {
  const navigate = useNavigate();

  // 2. PEGA OS DADOS DO CONTEXTO
  const { user, logout, updateBalance, isAuthenticated, loading } = useAuth();

  // 3. O saldo agora vem DIRETAMENTE do contexto
  const balance = user?.balance || 0;

  const [balanceVisible, setBalanceVisible] = useState(true);
  const [modalOpen, setModalOpen] = useState(null); // 'deposit', 'Saque', 'pix', 'transactions'
  const [feedbackMessage, setFeedbackMessage] = useState('');

  // 4. Proteção de Rota ATUALIZADA
  useEffect(() => {
    // Se não está carregando E não está autenticado, volta pro login
    if (!loading && !isAuthenticated) {
      navigate('/login', { replace: true });
    }
  }, [isAuthenticated, loading, navigate]);

  // 5. Função de Logout (agora chama o logout do Contexto)
  const handleLogout = () => {
    logout();
    // A rota protegida (useEffect) vai cuidar do redirecionamento
    navigate('/login', { state: null, replace: true });
  };

  // 6. Função de Sucesso (chama o updateBalance do Contexto)
  const handleTransactionSuccess = (newBalance, message) => {
    updateBalance(newBalance); // <-- ATUALIZA O CONTEXTO E LOCALSTORAGE
    setModalOpen(null);
    setFeedbackMessage(message);
    setTimeout(() => setFeedbackMessage(''), 3000);
  };

  // Se estiver carregando (verificando o localStorage) ou se não houver usuário,
  // não renderiza nada para evitar "piscar" a tela.
  if (loading || !user) {
    return null;
  }

  return (
    <>
      {/* --- Renderização dos Modais --- */}
      {modalOpen === 'deposit' && (
        <DepositModal
          userId={user.id}
          onClose={() => setModalOpen(null)}
          onDepositSuccess={handleTransactionSuccess}
        />
      )}
      {modalOpen === 'Saque' && (
        <SaqueModal
          userId={user.id}
          currentBalance={balance}
          onClose={() => setModalOpen(null)}
          onSaqueSuccess={handleTransactionSuccess}
        />
      )}
      {modalOpen === 'pix' && (
        <PixModal
          userId={user.id}
          currentBalance={balance}
          onClose={() => setModalOpen(null)}
          onPixSuccess={handleTransactionSuccess}
        />
      )}
      {modalOpen === 'transactions' && (
        <TransactionsModal
          userId={user.id}
          onClose={() => setModalOpen(null)}
        />
      )}

      {/* --- A TELA PRINCIPAL --- */}
      <div className="min-h-screen w-full bg-gray-100">
        <nav className="bg-white shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-16">
              <div className="shrink-0 flex items-center">
                <h1 className="text-2xl font-bold text-blue-600">TechMarket Bank</h1>
              </div>
              <div className="flex items-center">
                <button onClick={handleLogout} className="text-sm font-medium text-gray-600 hover:text-gray-900">
                  Sair
                </button>
              </div>
            </div>
          </div>
        </nav>

        <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">

          <h2 className="text-3xl font-semibold text-gray-800 mb-6">
            {/* O nome agora vem do 'user' do contexto */}
            Bem-vindo de volta, {user.name}!
          </h2>

          {feedbackMessage && (
            <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded-lg relative mb-6">
              {feedbackMessage}
            </div>
          )}

          <div className="bg-white rounded-2xl shadow-xl p-6 md:p-8 mb-8">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-500">Saldo Atual</h3>
              <button onClick={() => setBalanceVisible(!balanceVisible)} className="text-gray-400 hover:text-gray-600">
                {balanceVisible ? <EyeSlashIcon className="h-6 w-6" /> : <EyeIcon className="h-6 w-6" />}
              </button>
            </div>

            <div className="text-5xl font-bold text-gray-900">
              {/* O saldo agora vem do 'balance' do contexto */}
              {balanceVisible
                ? `R$ ${balance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
                : 'R$ ●●●●,●●'
              }
            </div>
          </div>

          <div>
            <h3 className="text-2xl font-semibold text-gray-800 mb-4">Acesso Rápido</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">

              <button onClick={() => setModalOpen('Saque')} className="bg-white p-6 rounded-2xl shadow-md hover:shadow-lg transition-shadow duration-300 flex flex-col items-center justify-center text-center">
                <ArrowDownCircleIcon className="h-12 w-12 text-blue-600 mb-3" />
                <span className="text-lg font-semibold text-gray-700">Realizar Saque</span>
              </button>

              <button onClick={() => setModalOpen('deposit')} className="bg-white p-6 rounded-2xl shadow-md hover:shadow-lg transition-shadow duration-300 flex flex-col items-center justify-center text-center">
                <ArrowUpCircleIcon className="h-12 w-12 text-blue-600 mb-3" />
                <span className="text-lg font-semibold text-gray-700">Fazer Depósito</span>
              </button>

              <button onClick={() => setModalOpen('pix')} className="bg-white p-6 rounded-2xl shadow-md hover:shadow-lg transition-shadow duration-300 flex flex-col items-center justify-center text-center">
                <FaPix className="h-12 w-12 text-blue-600 mb-3" />
                <span className="text-lg font-semibold text-gray-700">PIX</span>
              </button>

              <button onClick={() => setModalOpen('transactions')} className="bg-white p-6 rounded-2xl shadow-md hover:shadow-lg transition-shadow duration-300 flex flex-col items-center justify-center text-center">
                <ClipboardDocumentListIcon className="h-12 w-12 text-blue-600 mb-3" />
                <span className="text-lg font-semibold text-gray-700">Últimos Registros</span>
              </button>

            </div>
          </div>
        </main>
      </div>
    </>
  );
}

export default Dashboard;