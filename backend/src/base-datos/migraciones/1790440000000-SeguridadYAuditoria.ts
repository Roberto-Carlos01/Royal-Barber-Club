import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeguridadYAuditoria1790440000000 implements MigrationInterface {
  name = 'SeguridadYAuditoria1790440000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "usuarios" ADD COLUMN IF NOT EXISTS "intentos_fallidos" integer NOT NULL DEFAULT 0`);
    await queryRunner.query(`ALTER TABLE "usuarios" ADD COLUMN IF NOT EXISTS "bloqueado_hasta" TIMESTAMP WITH TIME ZONE`);
    await queryRunner.query(`ALTER TABLE "auditoria" ADD COLUMN IF NOT EXISTS "tipo_evento" character varying(30) NOT NULL DEFAULT 'ACCION'`);
    await queryRunner.query(`ALTER TABLE "auditoria" ADD COLUMN IF NOT EXISTS "navegador" character varying(200)`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_auditoria_tipo_evento_fecha" ON "auditoria" ("tipo_evento", "fecha")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "public"."IDX_auditoria_tipo_evento_fecha"`);
    await queryRunner.query(`ALTER TABLE "auditoria" DROP COLUMN IF EXISTS "navegador"`);
    await queryRunner.query(`ALTER TABLE "auditoria" DROP COLUMN IF EXISTS "tipo_evento"`);
    await queryRunner.query(`ALTER TABLE "usuarios" DROP COLUMN IF EXISTS "bloqueado_hasta"`);
    await queryRunner.query(`ALTER TABLE "usuarios" DROP COLUMN IF EXISTS "intentos_fallidos"`);
  }
}
