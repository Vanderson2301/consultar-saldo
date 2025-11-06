import React, { useState } from 'react';
import { IMaskInput } from 'react-imask';
import Modal from './Modal';

function DepositModal({ userId, onClose, onDepositSuccess }) {
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleDeposit = async (e) => {
    e.preventDefault();
    if (!amount || parseFloat(amount) <= 0) {
      setError("Por favor, insira um valor válido.");
      return;
    }
    setIsLoading(true);
    setError('');
    try {
      const response = await fetch('http://localhost:3001/api/deposit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, amount: parseFloat(amount) })
      });
      const data = await response.json();
      if (response.ok) {
        onDepositSuccess(data.newBalance, "Depósito realizado com sucesso!");
      } else {
        setError(data.message);
      }
    } catch (err) {
      setError('Erro de rede. Tente novamente.');
    } finally { setIsLoading(false); }
  };

  return (
    <Modal onClose={onClose}>
      <h2 className="text-2xl font-bold text-center text-gray-800 mb-6">Fazer Depósito</h2>
      <form onSubmit={handleDeposit} className="space-y-4">
        <div>
          <label htmlFor="amount" className="block text-sm font-medium text-gray-700">
            Valor do Depósito (R$)
          </label>
          <IMaskInput
            mask={Number} scale={2} thousandsSeparator="." radix=","
            padFractionalZeros={true} normalizeZeros={true} mapToRadix={[',']}
            id="amount" required
            className="w-full px-4 py-3 mt-2 text-gray-900 bg-gray-100 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="0,00"
            onAccept={(value, mask) => setAmount(mask.unmaskedValue)}
          />
        </div>
        {error && <p className="text-sm text-red-600 text-center">{error}</p>}
        <button type="submit" disabled={isLoading} className="w-full px-4 py-3 font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50">
          {isLoading ? 'Depositando...' : 'Confirmar Depósito'}
        </button>
      </form>
    </Modal>
  );
}

export default DepositModal;