import { BaseEntity } from "src/shared/entity/base.entity";
import { DefaultStatus } from "src/shared/enums/status.enum";
import { Column, Entity } from "typeorm";

@Entity()
export class MaintenanceHistory extends BaseEntity {
    @Column({ type: 'text', nullable: true })
    message: string;

    @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
    startTime: Date;

    @Column({ type: 'timestamp', nullable: true })
    endTime: Date;

    @Column({ type: 'text', nullable: true })
    reason: string;

    @Column({ type: 'int', nullable: true })
    estimatedDurationMinutes: number;

    @Column({ type: 'int', nullable: true })
    actualDurationMinutes: number;

    @Column({ default: true })
    allowAdminAccess: boolean;

    @Column({ type: 'json', nullable: true })
    whitelistedIps: string[];

    @Column({ type: 'timestamp', nullable: true, default: () => 'CURRENT_TIMESTAMP' })
    actualStartTime: Date;

    @Column({ type: 'timestamp', nullable: true })
    actualEndTime: Date;

    @Column({ default: false })
    isCompleted: boolean;
}