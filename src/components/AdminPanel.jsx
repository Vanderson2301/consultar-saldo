import React, { useState } from 'react';
import { IMaskInput } from 'react-imask';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext'; // Importa o useAuth

function AdminPanel() {
  const [cpf, setCpf] = useState('');
  const [message, setMessage] = useState(''); // Para feedback (sucesso/erro)
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth(); // Pega o usuário logado

  const handleDelete = async () => {
    const isConfirmed = window.confirm(
      `ATENÇÃO: Você tem CERTEZA que deseja apagar permanentemente o usuário com o CPF: ${cpf}?
      
Todos os saldos e históricos de transação serão perdidos.`
    );

    if (!isConfirmed) return;

    setIsLoading(true);
    setMessage('');

    try {
      const response = await fetch('http://localhost:3001/api/user', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cpf: cpf })
      });

      const data = await response.json();

      if (response.ok) {
        setMessage(data.message); 
        setCpf(''); 
        // Se o admin apagou a si mesmo, faz logout
        if (user && user.cpf === cpf.replace(/\D/g, '')) {
          navigate('/login', { replace: true });
        }
      } else {
        setMessage(`Erro: ${data.message}`);
      }

    } catch (err) {
      setMessage("Erro de rede. O servidor está offline?");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-gray-900 p-8 flex flex-col items-center">
      <div className="w-full max-w-md p-8 bg-white rounded-2xl shadow-xl">
        <h1 className="text-3xl font-bold text-center text-red-600 mb-6">
          Painel de Administrador
        </h1>
        <p className="text-center text-gray-600 mb-6">
          Ferramenta de exclusão de conta. Use com extremo cuidado.
        </p>
        
        <div className="space-y-4">
          <div>
            <label htmlFor="cpf_delete" className="block text-sm font-medium text-gray-700">
              CPF do Usuário a ser Excluído
            </label>
            <IMaskInput
              mask="000.000.000-00"
              id="cpf_delete"
              required
              className="w-full px-4 py-3 mt-2 text-gray-900 bg-gray-100 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
              placeholder="000.000.000-00"
              value={cpf}
              onAccept={(value) => setCpf(value)}
            />
          </div>

          <button
            onClick={handleDelete}
            disabled={isLoading || cpf.length < 14} // Desativa se o CPF não estiver completo
            className="w-full px-4 py-3 font-semibold text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:bg-gray-400"
          >
            {isLoading ? "Excluindo..." : "Excluir Usuário Permanentemente"}
          </button>

          {message && (
            <p className={`text-center font-medium ${message.startsWith('Erro') ? 'text-red-600' : 'text-green-600'}`}>
              {message}
            </p>
          )}

          <button
            onClick={() => navigate('/dashboard')} // Botão de voltar
            className="w-full mt-4 text-center text-blue-600 hover:underline"
          >
            Voltar ao Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}

export default AdminPanel;