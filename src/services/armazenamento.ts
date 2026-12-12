const BANCO = 'bancatcc-arquivos';
const LOJA = 'pdfs';

function abrirBanco(): Promise<IDBDatabase> {
  return new Promise((resolver, rejeitar) => {
    const pedido = indexedDB.open(BANCO, 1);
    pedido.onupgradeneeded = () => pedido.result.createObjectStore(LOJA);
    pedido.onsuccess = () => resolver(pedido.result);
    pedido.onerror = () => rejeitar(new Error('Não foi possível acessar o armazenamento do navegador.'));
  });
}

async function executar<T>(modo: IDBTransactionMode, acao: (loja: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const banco = await abrirBanco();
  return new Promise((resolver, rejeitar) => {
    const pedido = acao(banco.transaction(LOJA, modo).objectStore(LOJA));
    pedido.onsuccess = () => resolver(pedido.result);
    pedido.onerror = () => rejeitar(new Error('Falha ao acessar o arquivo armazenado.'));
  });
}

/** O JSON Server guarda só os metadados; o conteúdo do PDF fica no IndexedDB deste navegador. */
export const armazenamento = {
  guardar: (chave: string, arquivo: Blob) => executar('readwrite', (loja) => loja.put(arquivo, chave)),
  async obter(chave: string): Promise<Blob> {
    const arquivo = await executar<Blob | undefined>('readonly', (loja) => loja.get(chave));
    if (!arquivo) throw new Error('O conteúdo deste PDF não está disponível neste navegador.');
    return arquivo;
  },
  async abrir(chave: string): Promise<void> {
    const url = URL.createObjectURL(await this.obter(chave));
    window.open(url, '_blank');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  },
  async baixar(chave: string, nome: string): Promise<void> {
    const url = URL.createObjectURL(await this.obter(chave));
    const link = document.createElement('a');
    link.href = url;
    link.download = nome;
    link.click();
    URL.revokeObjectURL(url);
  },
};
