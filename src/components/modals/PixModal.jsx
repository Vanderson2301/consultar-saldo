import React, { useState } from 'react';
import { IMaskInput, IMask } from 'react-imask';
import Modal from './Modal';

function PixModal({ userId, currentBalance, onClose, onPixSuccess }) {
  const [amount, setAmount] = useState('');
  const [recipient, setRecipient] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const pixMask = {
    mask: IMask.MaskedDynamic,
    dispatch: (appended, dynamicMasked) => {
      const value = dynamicMasked.value + (appended || '');
      const digits = value.replace(/\D/g, '');
      if (value.startsWith('(')) {
        return { mask: digits.length <= 10 ? '(00) 0000-0000' : '(00) 00000-0000' };
      }
      return { mask: '000.000.000-00' };
    }
  };

  const handlePix = async (e) => {
    e.preventDefault();
    const fAmount = parseFloat(amount);
    if (!fAmount || fAmount <= 0) { setError("Insira um valor de PIX válido."); return; }
    if (!recipient) { setError("Insira a chave (CPF/Telefone) do destinatário."); return; }
    if (fAmount > currentBalance) { setError('Saldo insuficiente.'); return; }
    setIsLoading(true);
    setError('');

    try {
      const response = await fetch('http://localhost:3001/api/pix', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderUserId: userId,
          amount: fAmount,
          recipientIdentifier: recipient
        })
      });
      const data = await response.json();
      if (response.ok) {
        onPixSuccess(data.newBalance, data.message);
      } else {
        setError(data.message);
      }
    } catch (err) {
      setError('Erro de rede. Tente novamente.');
    } finally { setIsLoading(false); }
  };

  return (
    <Modal onClose={onClose}>
      <h2 className="text-2xl font-bold text-center text-gray-800 mb-6">Fazer PIX</h2>
      <form onSubmit={handlePix} className="space-y-4">
        <div>
          <label htmlFor="recipient" className="block text-sm font-medium text-gray-700">
            CPF ou Telefone do Destinatário
          </label>
          <IMaskInput
            mask={pixMask} id="recipient" required
            className="w-full px-4 py-3 mt-2 text-gray-900 bg-gray-100 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Digite um CPF ou Telefone"
            onAccept={(value) => setRecipient(value)}
          />
        </div>
        <div>
          <label htmlFor="pix_amount" className="block text-sm font-medium text-gray-700">
            Valor (R$)
          </label>
          <IMaskInput
            mask={Number} scale={2} thousandsSeparator="." radix=","
            padFractionalZeros={true} normalizeZeros={true} mapToRadix={[',']}
            id="pix_amount" required
            className="w-full px-4 py-3 mt-2 text-gray-900 bg-gray-100 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="0,00"
            onAccept={(value, mask) => setAmount(mask.unmaskedValue)}
          />
        </div>
        {error && <p className="text-sm text-red-600 text-center">{error}</p>}
        <button type="submit" disabled={isLoading} className="w-full px-4 py-3 font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50">
          {isLoading ? 'Enviando...' : 'Confirmar PIX'}
        </button>
      </form>
    </Modal>
  );
}

export default PixModal;