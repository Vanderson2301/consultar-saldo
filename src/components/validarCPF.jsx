/**
  @param {string} cpf - O CPF (pode conter pontos/traços).
  @returns {boolean} - True se os dígitos verificadores forem válidos.
 */
export function validarCPF(cpf) {
  const cpfLimpo = cpf.replace(/\D/g, '');

  // 1. Verifica se todos os dígitos são iguais (ex: 111.111.111-11)
  if (/^(\d)\1{10}$/.test(cpfLimpo)) {
    return false;
  }

  // 2. Cálculo do primeiro dígito verificador
  let soma = 0;
  for (let i = 0; i < 9; i++) {
    soma += parseInt(cpfLimpo[i]) * (10 - i);
  }
  let resto = soma % 11;
  let dv1 = resto < 2 ? 0 : 11 - resto;

  // 3. Verifica o primeiro dígito
  if (dv1 !== parseInt(cpfLimpo[9])) {
    return false;
  }

  // 4. Cálculo do segundo dígito verificador
  soma = 0;
  for (let i = 0; i < 10; i++) {
    soma += parseInt(cpfLimpo[i]) * (11 - i);
  }
  resto = soma % 11;
  let dv2 = resto < 2 ? 0 : 11 - resto;

  // 5. Verifica o segundo dígito e retorna
  return dv2 === parseInt(cpfLimpo[10]);
}