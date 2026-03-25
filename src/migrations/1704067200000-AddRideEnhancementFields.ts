import { MigrationInterface, QueryRunner } from "typeorm";

export class AddRideEnhancementFields1704067200000 implements MigrationInterface {
    name = 'AddRideEnhancementFields1704067200000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "rides" 
            ADD COLUMN "driverToPickupDuration" integer,
            ADD COLUMN "estimatedArrivalAt" timestamp,
            ADD COLUMN "countdownEndTime" timestamp
        `);
        
        await queryRunner.query(`
            COMMENT ON COLUMN "rides"."driverToPickupDuration" IS 'Duration from driver location to pickup location in minutes'
        `);
        
        await queryRunner.query(`
            COMMENT ON COLUMN "rides"."estimatedArrivalAt" IS 'Estimated arrival time at pickup location'
        `);
        
        await queryRunner.query(`
            COMMENT ON COLUMN "rides"."countdownEndTime" IS 'End time for hourly/daily ride countdown'
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "rides" 
            DROP COLUMN "countdownEndTime",
            DROP COLUMN "estimatedArrivalAt",
            DROP COLUMN "driverToPickupDuration"
        `);
    }
}