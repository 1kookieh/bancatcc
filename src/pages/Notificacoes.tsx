import Alert from '../components/Alert';
import Button from '../components/Button';
import Card from '../components/Card';
import ListaNotificacoes from '../components/ListaNotificacoes';
import Spinner from '../components/Spinner';
import { useAuth } from '../hooks/useAuth';
import { useCarregar } from '../hooks/useCarregar';
import { notificacaoService } from '../services/notificacaoService';

export default function Notificacoes() {
  const { sessao } = useAuth();
  const usuarioId = sessao?.usuario.id ?? 0;
  const { dados, carregando, erro, recarregar } = useCarregar(() => notificacaoService.listarPorUsuario(usuarioId), [usuarioId]);

  if (carregando) return <Spinner />;
  if (erro || !dados) return <Alert variant="danger">{erro}</Alert>;
  const naoLidas = dados.filter((n) => !n.lida).length;

  return (
    <>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div>
          <h1 className="h4 mb-0">Notificações</h1>
          <p className="texto-suave mb-0">{naoLidas === 0 ? 'Tudo em dia.' : `${naoLidas} não lida${naoLidas > 1 ? 's' : ''}.`}</p>
        </div>
        {naoLidas > 0 && (
          <Button
            variant="outline-primary"
            size="sm"
            onClick={async () => {
              await notificacaoService.marcarTodasLidas(usuarioId);
              recarregar();
            }}
          >
            Marcar todas como lidas
          </Button>
        )}
      </div>
      <Card>
        <ListaNotificacoes
          itens={dados}
          aoMarcarLida={async (n) => {
            await notificacaoService.atualizar(n.id, { lida: true });
            recarregar();
          }}
        />
      </Card>
    </>
  );
}
