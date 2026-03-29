import axios from 'axios';

export interface CEPData {
  cep: string;
  logradouro: string;
  complemento: string;
  bairro: string;
  localidade: string;
  uf: string;
  estado: string;
}

export interface CurrencyQuote {
  code: string;
  codein: string;
  name: string;
  high: string;
  low: string;
  bid: string;
  ask: string;
  timestamp: string;
  create_date: string;
}

export type CurrencyData = Record<string, CurrencyQuote>;

/**
 * Consulta cotações de moedas via AwesomeAPI
 * Pares aceitos: USD-BRL, EUR-BRL, BTC-BRL, etc.
 * Referência: https://economia.awesomeapi.com.br/json/last/{pairs}
 */
export async function getCurrency(pairs: string[]): Promise<CurrencyData> {
  const pairsStr = pairs.map(p => p.toUpperCase()).join(',');
  const response = await axios.get<CurrencyData>(
    `https://economia.awesomeapi.com.br/json/last/${pairsStr}`
  );
  return response.data;
}

/**
 * Consulta endereço via CEP brasileiro usando ViaCEP
 */
export async function getCEP(cep: string): Promise<CEPData> {
  const cleanCEP = cep.replace(/\D/g, '');

  if (cleanCEP.length !== 8) {
    throw new Error('CEP deve conter 8 dígitos');
  }

  const response = await axios.get<CEPData>(`https://viacep.com.br/ws/${cleanCEP}/json/`);

  if ('erro' in response.data) {
    throw new Error('CEP não encontrado');
  }

  return response.data;
}
