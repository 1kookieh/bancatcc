export const BASE_URL = 'http://localhost:3001';

export type Filtros = Record<string, string | number | boolean | undefined>;

export function montarQuery(filtros?: Filtros): string {
  if (!filtros) return '';
  const params = new URLSearchParams();
  for (const [chave, valor] of Object.entries(filtros)) {
    if (valor !== undefined) params.append(chave, String(valor));
  }
  const texto = params.toString();
  return texto ? `?${texto}` : '';
}

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  let resp: Response | undefined;
  for (let tentativa = 0; tentativa < 3 && !resp; tentativa++) {
    try {
      resp = await fetch(`${BASE_URL}${path}`, {
        ...options,
        headers: { 'Content-Type': 'application/json', ...options.headers },
      });
    } catch {
      await new Promise((resolver) => setTimeout(resolver, 300));
    }
  }
  if (!resp) {
    throw new Error('Não foi possível conectar à API. Execute "npm run api" e tente novamente.');
  }
  if (!resp.ok) throw new Error(`Erro ${resp.status} em ${path}`);
  return resp.json() as Promise<T>;
}

export function mensagemDeErro(erro: unknown): string {
  return erro instanceof Error ? erro.message : 'Ocorreu um erro inesperado.';
}

export function criarCrud<T extends { id: number }, N>(recurso: string) {
  return {
    listar: (filtros?: Filtros) => request<T[]>(`/${recurso}${montarQuery(filtros)}`),
    buscarPorId: (id: number) => request<T>(`/${recurso}/${id}`),
    criar: (dados: N) =>
      request<T>(`/${recurso}`, { method: 'POST', body: JSON.stringify(dados) }),
    atualizar: (id: number, dados: Partial<T>) =>
      request<T>(`/${recurso}/${id}`, { method: 'PATCH', body: JSON.stringify(dados) }),
    excluir: (id: number) => request<void>(`/${recurso}/${id}`, { method: 'DELETE' }),
  };
}

export async function existemRegistros(recurso: string, filtros: Filtros): Promise<boolean> {
  const lista = await request<unknown[]>(`/${recurso}${montarQuery(filtros)}`);
  return lista.length > 0;
}
