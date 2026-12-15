export interface MensajeSaliente {
  destino: string;
  asunto: string;
  contenido: string;
}

export interface CanalEnvio {
  readonly nombre: string;
  enviar(mensaje: MensajeSaliente): Promise<boolean>;
}
