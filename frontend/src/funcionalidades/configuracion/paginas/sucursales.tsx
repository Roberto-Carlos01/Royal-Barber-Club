import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Clock, MapPin, Pencil, Phone, Plus, Save } from 'lucide-react';
import { useMutacion, useSucursales, enviar } from '@/api/consultas';
import type { HorarioSucursal, Sucursal } from '@/tipos/contratos';
import { EncabezadoPagina } from '@/componentes/comunes/encabezado-pagina';
import { Cargando } from '@/componentes/comunes/estados';
import { Campo } from '@/componentes/comunes/campo';
import { Tarjeta } from '@/componentes/ui/tarjeta';
import { Boton } from '@/componentes/ui/boton';
import { Casilla, Entrada } from '@/componentes/ui/entrada';
import { Dialogo } from '@/componentes/ui/dialogo';
import { Insignia } from '@/componentes/ui/insignia';
import { DIAS_SEMANA } from '@/lib/utilidades';

interface DatosSucursal {
  nombre: string;
  direccion: string;
  telefono: string;
  activa: boolean;
}

function FormularioSucursal({ sucursal, alCerrar }: { sucursal: Sucursal | null; alCerrar: () => void }) {
  const formulario = useForm<DatosSucursal>({
    defaultValues: { nombre: sucursal?.nombre ?? '', direccion: sucursal?.direccion ?? '', telefono: sucursal?.telefono ?? '', activa: sucursal?.activa ?? true },
  });
  const guardar = useMutacion(
    (datos: DatosSucursal) => {
      const cuerpo = { nombre: datos.nombre, direccion: datos.direccion, ...(datos.telefono ? { telefono: datos.telefono } : {}) };
      return sucursal ? enviar.patch(`/sucursales/${sucursal.id}`, { ...cuerpo, activa: datos.activa }) : enviar.post('/sucursales', cuerpo);
    },
    { exito: 'Sucursal guardada', invalidar: [['sucursales']], alTerminar: alCerrar },
  );
  return (
    <Dialogo
      abierto
      alCambiar={(abierto) => !abierto && alCerrar()}
      titulo={sucursal ? 'Editar sucursal' : 'Nueva sucursal'}
      pie={
        <Boton cargando={guardar.isPending} onClick={formulario.handleSubmit((datos) => guardar.mutate(datos))}>
          Guardar
        </Boton>
      }
    >
      <form className="flex flex-col gap-4">
        <Campo etiqueta="Nombre">
          <Entrada {...formulario.register('nombre', { required: true })} />
        </Campo>
        <Campo etiqueta="Dirección">
          <Entrada {...formulario.register('direccion', { required: true })} />
        </Campo>
        <Campo etiqueta="Teléfono">
          <Entrada {...formulario.register('telefono')} />
        </Campo>
        {sucursal && (
          <label className="flex items-center gap-2 text-sm">
            <Casilla {...formulario.register('activa')} /> Sucursal activa (visible para reservas)
          </label>
        )}
      </form>
    </Dialogo>
  );
}

function EditorHorarios({ sucursal, alCerrar }: { sucursal: Sucursal; alCerrar: () => void }) {
  const [horarios, setHorarios] = useState<(HorarioSucursal & { abierto: boolean })[]>(
    DIAS_SEMANA.map((_, dia) => {
      const existente = sucursal.horarios.find((horario) => horario.diaSemana === dia);
      return {
        diaSemana: dia,
        horaApertura: existente?.horaApertura.slice(0, 5) ?? '09:00',
        horaCierre: existente?.horaCierre.slice(0, 5) ?? '20:00',
        abierto: Boolean(existente),
      };
    }),
  );
  const guardar = useMutacion(
    () =>
      enviar.put(`/sucursales/${sucursal.id}/horarios`, {
        horarios: horarios.filter((horario) => horario.abierto).map(({ diaSemana, horaApertura, horaCierre }) => ({ diaSemana, horaApertura, horaCierre })),
      }),
    { exito: 'Horarios actualizados', invalidar: [['sucursales']], alTerminar: alCerrar },
  );
  const actualizar = (dia: number, cambios: Partial<HorarioSucursal & { abierto: boolean }>) =>
    setHorarios(horarios.map((horario) => (horario.diaSemana === dia ? { ...horario, ...cambios } : horario)));

  return (
    <Dialogo
      abierto
      alCambiar={(abierto) => !abierto && alCerrar()}
      titulo={`Horario de atención · ${sucursal.nombre}`}
      pie={
        <Boton cargando={guardar.isPending} onClick={() => guardar.mutate(undefined)}>
          <Save /> Guardar horarios
        </Boton>
      }
    >
      <div className="flex flex-col gap-2">
        {horarios.map((horario) => (
          <div key={horario.diaSemana} className="grid grid-cols-[7rem_1fr_1fr] items-center gap-2">
            <label className="flex items-center gap-2 text-sm font-semibold">
              <Casilla checked={horario.abierto} onChange={(evento) => actualizar(horario.diaSemana, { abierto: evento.target.checked })} />
              {DIAS_SEMANA[horario.diaSemana]}
            </label>
            <Entrada type="time" disabled={!horario.abierto} value={horario.horaApertura} onChange={(evento) => actualizar(horario.diaSemana, { horaApertura: evento.target.value })} />
            <Entrada type="time" disabled={!horario.abierto} value={horario.horaCierre} onChange={(evento) => actualizar(horario.diaSemana, { horaCierre: evento.target.value })} />
          </div>
        ))}
      </div>
    </Dialogo>
  );
}

export default function PaginaSucursales() {
  const { data: sucursales, isLoading } = useSucursales();
  const [editando, setEditando] = useState<Sucursal | null | undefined>(undefined);
  const [horarios, setHorarios] = useState<Sucursal | null>(null);

  return (
    <>
      <EncabezadoPagina
        titulo="Sucursales"
        descripcion="Preparado para crecer: agrega nuevas sucursales cuando las abras."
        acciones={
          <Boton onClick={() => setEditando(null)}>
            <Plus /> Nueva sucursal
          </Boton>
        }
      />
      {isLoading ? (
        <Cargando />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {sucursales?.map((sucursal) => (
            <Tarjeta key={sucursal.id} className="p-6">
              <div className="flex items-start justify-between">
                <h3 className="font-display text-2xl">{sucursal.nombre}</h3>
                {sucursal.activa ? <Insignia tono="exito">Activa</Insignia> : <Insignia>Inactiva</Insignia>}
              </div>
              <p className="mt-2 flex items-center gap-2 text-sm text-texto-suave">
                <MapPin className="size-4" /> {sucursal.direccion}
              </p>
              {sucursal.telefono && (
                <p className="flex items-center gap-2 text-sm text-texto-suave">
                  <Phone className="size-4" /> {sucursal.telefono}
                </p>
              )}
              <div className="mt-4 grid grid-cols-2 gap-x-4 text-sm">
                {sucursal.horarios.map((horario) => (
                  <div key={horario.diaSemana} className="flex justify-between border-b border-borde/50 py-1">
                    <span className="text-texto-suave">{DIAS_SEMANA[horario.diaSemana].slice(0, 3)}</span>
                    <span>
                      {horario.horaApertura.slice(0, 5)}–{horario.horaCierre.slice(0, 5)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-5 flex gap-2">
                <Boton variante="contorno" tamano="sm" onClick={() => setEditando(sucursal)}>
                  <Pencil /> Editar
                </Boton>
                <Boton variante="contorno" tamano="sm" onClick={() => setHorarios(sucursal)}>
                  <Clock /> Horarios
                </Boton>
              </div>
            </Tarjeta>
          ))}
        </div>
      )}
      {editando !== undefined && <FormularioSucursal sucursal={editando} alCerrar={() => setEditando(undefined)} />}
      {horarios && <EditorHorarios sucursal={horarios} alCerrar={() => setHorarios(null)} />}
    </>
  );
}
