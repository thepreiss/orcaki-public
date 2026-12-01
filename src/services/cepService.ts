export interface CepAddress {
  cep: string;
  street: string;
  neighborhood: string;
  city: string;
  state: string;
}

/**
 * Fetches address data for a given CEP using BrasilAPI as the primary source
 * and ViaCEP as a fallback.
 * 
 * @param cep CEP string (optionally formatted)
 * @returns Promise<CepAddress>
 */
export const fetchAddressByCep = async (cep: string): Promise<CepAddress> => {
  const cleanCep = cep.replace(/\D/g, '');
  
  if (cleanCep.length !== 8) {
    throw new Error('CEP deve conter exatamente 8 números.');
  }

  try {
    // Primary API: BrasilAPI (fast, modern, commercial friendly)
    const response = await fetch(`https://brasilapi.com.br/api/cep/v1/${cleanCep}`);
    if (!response.ok) {
      throw new Error(`BrasilAPI retornou status: ${response.status}`);
    }
    const data = await response.json();
    return {
      cep: data.cep,
      street: data.street || '',
      neighborhood: data.neighborhood || '',
      city: data.city,
      state: data.state,
    };
  } catch (error) {
    console.warn('Falha na BrasilAPI, tentando ViaCEP fallback...', error);
    
    // Fallback API: ViaCEP (standard public service)
    const response = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`);
    if (!response.ok) {
      throw new Error(`ViaCEP retornou status: ${response.status}`);
    }
    const data = await response.json();
    if (data.erro) {
      throw new Error('CEP não encontrado no ViaCEP.');
    }
    return {
      cep: cleanCep,
      street: data.logradouro || '',
      neighborhood: data.bairro || '',
      city: data.localidade,
      state: data.uf,
    };
  }
};
