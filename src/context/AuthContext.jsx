import React, { createContext, useState, useContext, useEffect } from 'react';

//Cria o Contexto
const AuthContext = createContext(null);

//Cria o "Provedor" (Provider)
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); // Controla o carregamento inicial

  //Efeito para carregar o usuário do LocalStorage ao iniciar o app
  useEffect(() => {
    const storedUser = localStorage.getItem('techmarket_user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    setLoading(false); // Termina o carregamento
  }, []);

  //Função de Login (chamada pelo Login.jsx)
  const login = (userData) => {
    localStorage.setItem('techmarket_user', JSON.stringify(userData)); // Salva no storage
    setUser(userData); // Atualiza o estado
  };

  //Função de Logout (chamada pelo Dashboard.jsx)
  const logout = () => {
    localStorage.removeItem('techmarket_user'); // Remove do storage
    setUser(null); // Limpa o estado
  };
  
  //Função para atualizar o saldo (chamada pelos modais via Dashboard)
  const updateBalance = (newBalance) => {
    if (user) {
      const updatedUser = { ...user, balance: newBalance };
      setUser(updatedUser);
      localStorage.setItem('techmarket_user', JSON.stringify(updatedUser));
    }
  };

  // Compartilha os valores (usuário, funções) com o app
  const value = {
    user,
    isAuthenticated: !!user, // Booleano: está logado?
    loading,
    login,
    logout,
    updateBalance
  };

  // Renderiza os 'children' (seu app) apenas se não estiver carregando
  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

// Hook customizado (para facilitar o uso)
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider');
  }
  return context;
}