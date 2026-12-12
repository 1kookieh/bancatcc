interface PassosProps {
  rotulos: string[];
  concluidos: number;
}

export default function Passos({ rotulos, concluidos }: PassosProps) {
  return (
    <div className="passos">
      {rotulos.map((rotulo, i) => {
        const classe = i < concluidos ? 'feito' : i === concluidos ? 'atual' : '';
        return (
          <div className={`passo ${classe}`} key={rotulo}>
            <div className="bolinha">{i < concluidos ? <i className="bi bi-check-lg" /> : i + 1}</div>
            {rotulo}
          </div>
        );
      })}
    </div>
  );
}
