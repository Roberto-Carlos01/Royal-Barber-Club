import { useEffect, useState } from 'react';
import { useCombosPublicos, useServiciosPublicos } from '@/funcionalidades/portal/api';
import { guardarCatalogo, leerCatalogo } from '@/offline/cola-sincronizacion';
import type { Combo, Servicio } from '@/tipos/contratos';

export function useCatalogoOffline() {
  const servicios = useServiciosPublicos();
  const combos = useCombosPublicos();
  const [respaldo, setRespaldo] = useState<{ servicios: Servicio[]; combos: Combo[] }>({ servicios: [], combos: [] });

  useEffect(() => {
    if (servicios.data) {
      void guardarCatalogo('servicios', servicios.data.datos);
    }
    if (combos.data) {
      void guardarCatalogo('combos', combos.data.datos);
    }
  }, [servicios.data, combos.data]);

  useEffect(() => {
    if (servicios.isError || combos.isError) {
      void Promise.all([leerCatalogo<Servicio[]>('servicios'), leerCatalogo<Combo[]>('combos')]).then(([listaServicios, listaCombos]) =>
        setRespaldo({ servicios: listaServicios ?? [], combos: listaCombos ?? [] }),
      );
    }
  }, [servicios.isError, combos.isError]);

  return {
    servicios: servicios.data?.datos ?? respaldo.servicios,
    combos: combos.data?.datos ?? respaldo.combos,
  };
}
