import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Camera, Pencil, Plus, Save, Trash2 } from 'lucide-react';
import { useConsulta, useMutacion, enviar } from '@/api/consultas';
import type { Empleado, EstadoEmpleado, Turno } from '@/tipos/contratos';
import { Cargando, MensajeError } from '@/componentes/comunes/estados';
import { Avatar } from '@/componentes/comunes/avatar';
import { Confirmar } from '@/componentes/comunes/confirmar';
import { Tarjeta, ContenidoTarjeta, EncabezadoTarjeta, TituloTarjeta, DescripcionTarjeta } from '@/componentes/ui/tarjeta';
import { Boton } from '@/componentes/ui/boton';
import { Entrada, Selector } from '@/componentes/ui/entrada';
import { InsigniaEstado } from '@/componentes/ui/insignia';
import { DIAS_SEMANA, fecha } from '@/lib/utilidades';
import { FormularioEmpleado } from '../componentes/formulario-empleado';

export default function PaginaDetalleEmpleado() {
  const { id } = useParams();
  const navegar = useNavigate();
  const entradaFoto = useRef<HTMLInputElement>(null);
  const { data: empleado, isLoading, error } = useConsulta<Empleado>(['empleados', id], `/empleados/${id}`);
  const [editando, setEditando] = useState(false);
  const [turnos, setTurnos] = useState<Turno[]>([]);

  useEffect(() => {
    if (empleado?.turnos) {
      setTurnos(empleado.turnos.map((turno) => ({ diaSemana: turno.diaSemana, horaInicio: turno.horaInicio.slice(0, 5), horaFin: turno.horaFin.slice(0, 5) })));
    }
  }, [empleado]);

  const invalidar = [['empleados'], ['barberos']];
  const subirFoto = useMutacion((archivo: File) => enviar.archivo(`/empleados/${id}/foto`, archivo), { exito: 'Foto actualizada', invalidar });
  const cambiarEstado = useMutacion((estado: EstadoEmpleado) => enviar.patch(`/empleados/${id}/estado`, { estado }), { exito: 'Estado actualizado', invalidar });
  const guardarTurnos = useMutacion(() => enviar.put(`/empleados/${id}/turnos`, { turnos }), { exito: 'Turnos guardados', invalidar });
  const eliminar = useMutacion(() => enviar.eliminar(`/empleados/${id}`), { exito: 'Empleado dado de baja', invalidar, alTerminar: () => navegar('/panel/empleados') });

  if (isLoading) {
    return <Cargando />;
  }
  if (error || !empleado) {
    return <MensajeError error={error} />;
  }

  return (
    <>
      <Link to="/panel/empleados" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-texto-suave hover:text-primario">
        <ArrowLeft className="size-4" /> Empleados
      </Link>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="relative">
            <Avatar nombre={empleado.nombreCompleto} foto={empleado.fotoUrl} className="size-16 text-lg" />
            <button onClick={() => entradaFoto.current?.click()} className="absolute -bottom-1 -right-1 rounded-full bg-primario p-1 text-primario-texto" aria-label="Cambiar foto">
              <Camera className="size-3.5" />
            </button>
            <input
              ref={entradaFoto}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              hidden
              onChange={(evento) => evento.target.files?.[0] && subirFoto.mutate(evento.target.files[0])}
            />
          </div>
          <div>
            <h1 className="font-display text-3xl">{empleado.nombreCompleto}</h1>
            <p className="text-sm text-texto-suave">
              {empleado.cargo === 'ENCARGADO' ? 'Encargado' : 'Barbero'} · {empleado.sucursal?.nombre} · @{empleado.usuario?.nombreUsuario}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Boton variante="contorno" onClick={() => setEditando(true)}>
            <Pencil /> Editar
          </Boton>
          <Confirmar
            titulo="Dar de baja"
            mensaje="El empleado no podrá iniciar sesión y dejará de aparecer en la agenda."
            peligro
            textoConfirmar="Dar de baja"
            alConfirmar={() => eliminar.mutateAsync(undefined)}
            disparador={(abrir) => (
              <Boton variante="fantasma" tamano="icono" onClick={abrir} aria-label="Dar de baja">
                <Trash2 />
              </Boton>
            )}
          />
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
        <div className="flex flex-col gap-6">
          <Tarjeta className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-texto-suave">Estado actual</p>
              <InsigniaEstado estado={empleado.estado} />
            </div>
            <Selector className="mt-3" value={empleado.estado} onChange={(evento) => cambiarEstado.mutate(evento.target.value as EstadoEmpleado)}>
              <option value="ACTIVO">Activo</option>
              <option value="PERMISO">Con permiso</option>
              <option value="DIA_LIBRE">Día libre</option>
              <option value="VACACIONES">De vacaciones</option>
            </Selector>
            <p className="mt-2 text-xs text-texto-suave">Se actualiza automáticamente según las ausencias registradas.</p>
          </Tarjeta>
          <Tarjeta className="p-5 text-sm">
            <p className="text-xs font-bold text-texto-suave">Datos personales</p>
            <dl className="mt-3 flex flex-col gap-1.5">
              <div>CI: {empleado.ci}</div>
              <div>Teléfono: {empleado.telefono}</div>
              <div>Dirección: {empleado.direccion ?? '—'}</div>
              <div>Nacimiento: {fecha(empleado.fechaNacimiento)}</div>
              <div>Correo: {empleado.usuario?.correo}</div>
            </dl>
          </Tarjeta>
        </div>
        <Tarjeta>
          <EncabezadoTarjeta>
            <TituloTarjeta>Turnos semanales</TituloTarjeta>
            <DescripcionTarjeta>Si no se configuran turnos, se usa el horario de la sucursal según el tipo de jornada.</DescripcionTarjeta>
          </EncabezadoTarjeta>
          <ContenidoTarjeta className="flex flex-col gap-3">
            {turnos.map((turno, indice) => (
              <div key={indice} className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-2">
                <Selector
                  value={turno.diaSemana}
                  onChange={(evento) => setTurnos(turnos.map((t, i) => (i === indice ? { ...t, diaSemana: Number(evento.target.value) } : t)))}
                >
                  {DIAS_SEMANA.map((dia, valor) => (
                    <option key={dia} value={valor}>
                      {dia}
                    </option>
                  ))}
                </Selector>
                <Entrada
                  type="time"
                  className="w-28"
                  value={turno.horaInicio}
                  onChange={(evento) => setTurnos(turnos.map((t, i) => (i === indice ? { ...t, horaInicio: evento.target.value } : t)))}
                />
                <Entrada
                  type="time"
                  className="w-28"
                  value={turno.horaFin}
                  onChange={(evento) => setTurnos(turnos.map((t, i) => (i === indice ? { ...t, horaFin: evento.target.value } : t)))}
                />
                <Boton variante="fantasma" tamano="icono" onClick={() => setTurnos(turnos.filter((_, i) => i !== indice))} aria-label="Quitar turno">
                  <Trash2 />
                </Boton>
              </div>
            ))}
            <div className="flex flex-wrap gap-2">
              <Boton variante="contorno" onClick={() => setTurnos([...turnos, { diaSemana: 1, horaInicio: '09:00', horaFin: '18:00' }])}>
                <Plus /> Agregar turno
              </Boton>
              <Boton cargando={guardarTurnos.isPending} onClick={() => guardarTurnos.mutate(undefined)}>
                <Save /> Guardar turnos
              </Boton>
            </div>
          </ContenidoTarjeta>
        </Tarjeta>
      </div>
      <FormularioEmpleado empleado={empleado} abierto={editando} alCambiar={setEditando} />
    </>
  );
}
