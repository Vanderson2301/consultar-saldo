import React, { useState } from 'react';
import { IMaskInput } from 'react-imask';
import { validarCPF } from './validarCPF';
import { useNavigate } from 'react-router-dom';

// Importe o hook do Contexto
import { useAuth } from '../context/AuthContext';

function Login() {
  const [cpfOrPhone, setCpfOrPhone] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [formError, setFormError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showRegisterPopup, setShowRegisterPopup] = useState(false);
  const [name, setName] = useState('');

  const navigate = useNavigate();
  // Pega a função 'login' do Contexto
  const { login } = useAuth();

  const cpfPhoneMask = [
    { mask: '000.000.000-00' },
    { mask: '(00) 0000-0000' },
    { mask: '(00) 00000-0000' }
  ];

  // --- FUNÇÃO DE LOGIN ---
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setIsLoading(true);

    // Validação do cliente
    const cpfLimpo = cpfOrPhone.replace(/\D/g, '');
    const ehTelefone = cpfOrPhone.startsWith('(');
    if (!ehTelefone) {
      if (cpfLimpo.length > 0 && cpfLimpo.length < 11) {
        setFormError('CPF incompleto.');
        setIsLoading(false);
        return;
      }
      if (cpfLimpo.length === 11) {
        if (!validarCPF(cpfOrPhone)) {
          setFormError('Este CPF não é válido.');
          setIsLoading(false);
          return;
        }
      }
    }

    // Tentar Fazer o Login (Backend)
    try {
      const response = await fetch('http://localhost:3001/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cpfOrPhone, birthDate })
      });
      const data = await response.json();

      if (response.ok) {
        login(data.user);
        navigate('/dashboard');
      } else {
        if (response.status === 404) {
          setFormError('Usuário não encontrado. Deseja se cadastrar?');
          setShowRegisterPopup(true);
        } else {
          setFormError(data.message);
        }
      }
    } catch (error) {
      setFormError('Não foi possível conectar ao servidor.');
    } finally {
      setIsLoading(false);
    }
  };

  // --- FUNÇÃO DE REGISTRO ---
  const handleRegister = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Por favor, insira seu nome.');
      return;
    }
    setIsLoading(true);
    setFormError('');

    try {
      const response = await fetch('http://localhost:3001/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, cpfOrPhone, birthDate })
      });
      const data = await response.json();

      if (response.ok) {
        login(data.user);
        setShowRegisterPopup(false);
        navigate('/dashboard');
      } else {
        setFormError(data.message);
      }
    } catch (error) {
      setFormError('Não foi possível conectar ao servidor.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center 
                   bg-linear-to-r from-blue-300 via-purple-500 to-pink-200 animated-gradient"
    >
      {/* --- O POPUP DE CADASTRO --- */}
      {showRegisterPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60">
          <div className="relative z-10 w-full max-w-md p-8 bg-white rounded-2xl shadow-xl">
            <h2 className="text-2xl font-bold text-center text-gray-800 mb-4">
              Criar Nova Conta
            </h2>
            <p className="text-center text-gray-600 mb-6">
              Vimos que você não tem cadastro. Por favor, insira seu nome para continuar.
            </p>
            <form onSubmit={handleRegister} className="space-y-6">
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                  Nome Completo
                </label>
                <input
                  id="name" name="name" type="text" required
                  className="w-full px-4 py-3 mt-2 text-gray-900 bg-gray-100 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Seu nome"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              {formError && (
                <p className="text-sm text-red-600 text-center">{formError}</p>
              )}
              <div className="flex gap-4">
                <button type="button" onClick={() => setShowRegisterPopup(false)} disabled={isLoading}
                  className="w-full px-4 py-3 font-semibold text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors">
                  Cancelar
                </button>
                <button type="submit" disabled={isLoading}
                  className="w-full px-4 py-3 font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50">
                  {isLoading ? 'Cadastrando...' : 'Confirmar Cadastro'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- A TELA DE LOGIN PRINCIPAL --- */}
      <div className="relative z-10 w-full max-w-md p-8 space-y-8 bg-white rounded-2xl shadow-xl">
        <h1 className="text-3xl font-bold text-center text-gray-800">
          Acessar conta
        </h1>
        <p className="text-center text-gray-600">
          Use seu CPF/Telefone e Data de Nascimento.
        </p>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="cpf_phone" className="block text-sm font-medium text-gray-700">
              CPF ou Telefone
            </label>
            <IMaskInput
              mask={cpfPhoneMask} id="cpf_phone" name="cpf_phone" type="text" required
              className={`w-full px-4 py-3 mt-2 text-gray-900 bg-gray-100 border rounded-lg 
                          focus:outline-none focus:ring-2 
                          ${formError && !showRegisterPopup ? 'border-red-500 ring-red-500' : 'border-gray-300 focus:ring-blue-500'}`}
              placeholder="000.000.000-00 ou (00) 00000-0000"
              value={cpfOrPhone}
              onAccept={(value) => setCpfOrPhone(value)}
            />
            {formError && !showRegisterPopup && (
              <p className="mt-1 text-sm text-red-600">{formError}</p>
            )}
          </div>
          <div>
            <label htmlFor="birthdate" className="block text-sm font-medium text-gray-700">
              Data de Nascimento
            </label>
            <IMaskInput
              mask="00/00/0000" id="birthdate" name="birthdate" type="text" required
              className={`w-full px-4 py-3 mt-2 text-gray-900 bg-gray-100 border border-gray-300 rounded-lg 
                          focus:outline-none focus:ring-2
                          ${formError.includes('Data') ? 'border-red-500 ring-red-500' : 'border-gray-300 focus:ring-blue-500'}`}
              placeholder="DD/MM/AAAA"
              value={birthDate}
              onAccept={(value) => setBirthDate(value)}
            />
          </div>
          <button type="submit" disabled={isLoading}
            className="w-full px-4 py-3 font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors disabled:opacity-50">
            {isLoading ? 'Verificando...' : 'Entrar'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Login;