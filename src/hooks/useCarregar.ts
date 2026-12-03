import { useCallback, useEffect, useRef, useState } from 'react';
import { mensagemDeErro } from '../services/api';

interface Resultado<T> {
  chave: string;
  dados: T | null;
  erro: string | null;
}

export function useCarregar<T>(carregar: () => Promise<T>, dependencias: readonly unknown[] = []) {
  const [versao, setVersao] = useState(0);
  const [resultado, setResultado] = useState<Resultado<T>>({ chave: '', dados: null, erro: null });
  const funcao = useRef(carregar);
  const chave = `${versao}:${JSON.stringify(dependencias)}`;

  useEffect(() => {
    funcao.current = carregar;
  });

  useEffect(() => {
    let ativo = true;
    funcao
      .current()
      .then((dados) => {
        if (ativo) setResultado({ chave, dados, erro: null });
      })
      .catch((e: unknown) => {
        if (ativo) setResultado((anterior) => ({ chave, dados: anterior.dados, erro: mensagemDeErro(e) }));
      });
    return () => {
      ativo = false;
    };
  }, [chave]);

  const recarregar = useCallback(() => setVersao((v) => v + 1), []);
  return { dados: resultado.dados, carregando: resultado.chave !== chave, erro: resultado.erro, recarregar };
}
