export function parseData(valor: string): Date {
  return new Date(valor.length === 10 ? `${valor}T00:00:00` : valor);
}

const doisDigitos = (n: number) => String(n).padStart(2, '0');

export function paraIsoLocal(d: Date): string {
  return (
    `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}` +
    `T${doisDigitos(d.getHours())}:${doisDigitos(d.getMinutes())}:00`
  );
}

export function paraDataIso(d: Date): string {
  return paraIsoLocal(d).slice(0, 10);
}

export function agoraIso(): string {
  return paraIsoLocal(new Date());
}

export function formatarData(valor?: string | null): string {
  if (!valor) return '-';
  return parseData(valor).toLocaleDateString('pt-BR');
}

export function formatarHora(valor: string): string {
  return parseData(valor).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

export function formatarDataHora(valor?: string | null): string {
  if (!valor) return '-';
  return `${formatarData(valor)} ${formatarHora(valor)}`;
}

export function somarDias(d: Date, dias: number): Date {
  const copia = new Date(d);
  copia.setDate(copia.getDate() + dias);
  return copia;
}
