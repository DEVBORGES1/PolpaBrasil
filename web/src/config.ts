// Único lugar onde a URL da API é definida.
// Pode ser trocada pela variável VITE_API_URL (arquivo web/.env), sem mexer no código.
export const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'
