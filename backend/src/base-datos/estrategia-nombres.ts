import { DefaultNamingStrategy, NamingStrategyInterface, Table } from 'typeorm';

function aSnake(texto: string): string {
  return texto
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1_$2')
    .toLowerCase();
}

export class EstrategiaNombresSnake extends DefaultNamingStrategy implements NamingStrategyInterface {
  tableName(nombreClase: string, nombrePersonalizado?: string): string {
    return nombrePersonalizado ?? aSnake(nombreClase);
  }

  columnName(nombrePropiedad: string, nombrePersonalizado: string | undefined, prefijos: string[]): string {
    return aSnake(prefijos.concat(nombrePersonalizado ?? nombrePropiedad).join('_'));
  }

  relationName(nombrePropiedad: string): string {
    return aSnake(nombrePropiedad);
  }

  joinColumnName(nombreRelacion: string, columnaReferenciada: string): string {
    return aSnake(`${nombreRelacion}_${columnaReferenciada}`);
  }

  joinTableName(primeraTabla: string, segundaTabla: string, propiedad: string): string {
    return aSnake(`${primeraTabla}_${propiedad.replace(/\./g, '_')}`);
  }

  joinTableColumnName(tabla: string, propiedad: string, columna?: string): string {
    return aSnake(`${tabla}_${columna ?? propiedad}`);
  }

  primaryKeyName(tabla: Table | string, columnas: string[]): string {
    return super.primaryKeyName(tabla, columnas);
  }
}
