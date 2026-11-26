// Ajuste aqui os dados da livraria.
export const STORE = {
  name: 'Amigos do Livro e Papelaria',
  shortName: 'Amigos do Livro',
  tagline: 'Livros e papelaria para todas as estantes',
  whatsapp: '5562999999999', // DDI + DDD + número, só dígitos
  email: 'contato@livraria.com.br',
  address: 'Endereço da loja, Cidade - UF',
  hours: 'Seg a Sex, 9h às 18h · Sáb, 9h às 13h',
  // Frete: o valor cobrado é calculado no banco (função calc_shipping em supabase/schema.sql).
  // Se mudar aqui, mude lá também.
  shippingFee: 15, // frete fixo para entrega (R$)
  freeShippingFrom: 150, // frete grátis a partir de (R$); use 0 para desativar
}

export const PAYMENT_METHODS = [
  { id: 'pix', label: 'Pix (enviamos a chave pelo WhatsApp)' },
  { id: 'cartao_retirada', label: 'Cartão na retirada/entrega' },
  { id: 'dinheiro', label: 'Dinheiro na retirada/entrega' },
] as const
