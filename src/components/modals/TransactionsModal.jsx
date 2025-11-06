import React, { useState, useEffect } from 'react';
import Modal from './Modal';
import { StarIcon } from '@heroicons/react/24/solid';

// Função para formatar o tipo de transação
const formatType = (type) => {
  const types = {
    'DEPOSIT': 'Depósito',
    'WITHDRAWAL': 'Saque',
    'PIX_SENT': 'PIX Enviado',
    'PIX_RECEIVED': 'PIX Recebido'
  };
  return types[type] || 'Transação';
};

// Função para formatar o valor
const formatAmount = (type, amount) => {
  const isDebit = type === 'WITHDRAWAL' || type === 'PIX_SENT';
  const prefix = isDebit ? '- ' : '+ ';
  const color = isDebit ? 'text-red-600' : 'text-green-600';

  // 1. Verifica se é de alto valor
  const isHighValue = amount > 5000;
  // 2. Adiciona negrito se for alto valor
  const fontWeight = isHighValue ? 'font-bold' : 'font-semibold';

  const formatted = amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  // 3. Aplica a classe de negrito
  return <span className={`${color} ${fontWeight}`}>{prefix}{formatted}</span>;
};


function TransactionsModal({ userId, onClose }) {
  const [transactions, setTransactions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Busca as transações
  useEffect(() => {
    const fetchTransactions = async () => {
      setIsLoading(true);
      try {
        const response = await fetch(`http://localhost:3001/api/transactions/${userId}`);
        if (!response.ok) throw new Error('Falha ao buscar transações.');
        const data = await response.json();
        setTransactions(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };
    fetchTransactions();
  }, [userId]);

  return (
    <Modal onClose={onClose}>
      <h2 className="text-2xl font-bold text-center text-gray-800 mb-6">Últimos Registros</h2>

      {/* Container com scroll */}
      <div className="space-y-4 max-h-96 overflow-y-auto pr-2">
        {isLoading && <p className="text-center text-gray-500">Carregando...</p>}
        {error && <p className="text-center text-red-600">{error}</p>}

        {!isLoading && transactions.length === 0 && (
          <p className="text-center text-gray-500">Nenhuma transação encontrada.</p>
        )}

        {/*Mapeamento dos itens*/}
        {transactions.map((tx) => {
          // 1. Verifica se é alto valor novamente
          const isHighValue = tx.amount > 5000;

          // 2. Define classes de destaque (fundo e borda)
          const containerClasses = `p-4 rounded-lg shadow-sm ${isHighValue
              ? 'bg-yellow-50 border border-yellow-300' // Destaque
              : 'bg-gray-50' // Normal
            }`;

          return (
            <div key={tx.transaction_id_text} className={containerClasses}>
              {/* Linha 1: Tipo e Valor */}
              <div className="flex justify-between items-center">
                <span className="font-semibold text-gray-800">
                  {formatType(tx.type)}
                </span>
                <span className="text-lg">
                  {/* Esta função aplica o negrito */}
                  {formatAmount(tx.type, tx.amount)}
                </span>
              </div>

              {/* Linha 2: Data e Destinatário */}
              <div className="text-sm text-gray-500 mt-2">
                <span>{new Date(tx.timestamp).toLocaleString('pt-BR')}</span>
                {tx.recipient_name && <span> - Para: {tx.recipient_name}</span>}
                {tx.sender_name && <span> - De: {tx.sender_name}</span>}
              </div>

              {/* Linha 3: ID e Selo de "Alto Valor" */}
              <div className="text-xs text-gray-400 mt-2 flex justify-between items-center">
                <span>ID: {tx.transaction_id_text}</span>

                {/* 3. Adiciona o "Selo" de Alto Valor */}
                {isHighValue && (
                  <span className="flex items-center px-2 py-0.5 text-xs font-semibold text-yellow-800 bg-yellow-200 rounded-full">
                    <StarIcon className="h-3 w-3 mr-1" />
                    ALTO VALOR
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}

export default TransactionsModal;