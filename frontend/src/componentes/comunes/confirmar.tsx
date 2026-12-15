import { useState, type ReactNode } from 'react';
import { Dialogo } from '@/componentes/ui/dialogo';
import { Boton } from '@/componentes/ui/boton';

interface PropiedadesConfirmar {
  disparador: (abrir: () => void) => ReactNode;
  titulo: string;
  mensaje: string;
  textoConfirmar?: string;
  peligro?: boolean;
  alConfirmar: () => Promise<unknown> | void;
}

export function Confirmar({ disparador, titulo, mensaje, textoConfirmar = 'Confirmar', peligro = false, alConfirmar }: PropiedadesConfirmar) {
  const [abierto, setAbierto] = useState(false);
  const [procesando, setProcesando] = useState(false);

  const confirmar = async () => {
    setProcesando(true);
    try {
      await alConfirmar();
      setAbierto(false);
    } finally {
      setProcesando(false);
    }
  };

  return (
    <>
      {disparador(() => setAbierto(true))}
      <Dialogo
        abierto={abierto}
        alCambiar={setAbierto}
        titulo={titulo}
        ancho="sm"
        pie={
          <>
            <Boton variante="contorno" onClick={() => setAbierto(false)}>
              Volver
            </Boton>
            <Boton variante={peligro ? 'peligro' : 'primario'} cargando={procesando} onClick={confirmar}>
              {textoConfirmar}
            </Boton>
          </>
        }
      >
        <p className="text-sm text-texto-suave">{mensaje}</p>
      </Dialogo>
    </>
  );
}
