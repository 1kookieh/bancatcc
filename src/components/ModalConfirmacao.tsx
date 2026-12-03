import type { ReactNode } from 'react';
import Button from './Button';
import Modal from './Modal';

interface ModalConfirmacaoProps {
  show: boolean;
  title: string;
  children: ReactNode;
  onConfirm: () => void;
  onClose: () => void;
  processando?: boolean;
  textoConfirmar?: string;
  variant?: 'danger' | 'primary' | 'success';
}

export default function ModalConfirmacao({
  show,
  title,
  children,
  onConfirm,
  onClose,
  processando = false,
  textoConfirmar = 'Confirmar',
  variant = 'danger',
}: ModalConfirmacaoProps) {
  return (
    <Modal
      show={show}
      title={title}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant={variant} onClick={onConfirm} disabled={processando}>
            {processando ? 'Processando...' : textoConfirmar}
          </Button>
        </>
      }
    >
      {children}
    </Modal>
  );
}
