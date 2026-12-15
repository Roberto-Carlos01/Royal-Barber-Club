# Modelo Entidad-Relación – Royal Barber Club

```mermaid
erDiagram
    SUCURSAL ||--o{ HORARIO_SUCURSAL : tiene
    SUCURSAL ||--o{ EMPLEADO : asigna
    SUCURSAL ||--o{ CITA : agenda
    SUCURSAL ||--o{ ATENCION : registra
    SUCURSAL ||--o{ STOCK_SUCURSAL : almacena
    SUCURSAL ||--o{ CAJA : opera
    SUCURSAL ||--o{ BLOQUEO_HORARIO : bloquea

    USUARIO ||--o| EMPLEADO : "credenciales de"
    USUARIO ||--o| CLIENTE : "credenciales de"
    USUARIO ||--o{ TOKEN_USUARIO : emite
    USUARIO ||--o{ NOTIFICACION : recibe

    EMPLEADO ||--o{ TURNO_EMPLEADO : cumple
    EMPLEADO ||--o{ ASISTENCIA : marca
    EMPLEADO ||--o{ AUSENCIA_EMPLEADO : solicita
    EMPLEADO ||--o{ COMISION : gana
    EMPLEADO ||--o{ LIQUIDACION_COMISION : cobra
    EMPLEADO }o--o{ CAPACITACION : asiste

    CLIENTE ||--o{ CITA : reserva
    CLIENTE ||--o{ ATENCION : recibe
    CLIENTE ||--o{ MOVIMIENTO_PUNTOS : acumula
    CLIENTE ||--o{ VALORACION : califica
    CLIENTE }o--o| EMPLEADO : "barbero preferido"

    SERVICIO }o--o{ COMBO : compone
    CITA ||--|{ DETALLE_CITA : contiene
    CITA ||--o| ATENCION : origina
    CITA ||--o{ PAGO : adelanto
    ATENCION ||--|{ DETALLE_ATENCION : contiene
    ATENCION ||--o| VALORACION : evalua
    ATENCION ||--o{ PAGO : cobra
    ATENCION ||--o{ COMISION : genera

    MARCA ||--o{ PRODUCTO : fabrica
    MARCA ||--o{ SEMINARIO_MARCA : dicta
    PRODUCTO ||--o{ STOCK_SUCURSAL : "stock"
    PRODUCTO ||--o{ LOTE_PRODUCTO : "lotes"
    PRODUCTO ||--o{ MOVIMIENTO_INVENTARIO : mueve
    VENTA ||--|{ DETALLE_VENTA : contiene
    PRODUCTO ||--o{ DETALLE_VENTA : vendido
    CAJA ||--o{ MOVIMIENTO_CAJA : registra
    PAGO ||--o| MOVIMIENTO_CAJA : asienta
```

Todas las entidades heredan `id (uuid)`, `creadoEn`, `actualizadoEn`, `eliminadoEn` (borrado lógico).
