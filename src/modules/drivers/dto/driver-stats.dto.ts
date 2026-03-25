import { ApiProperty } from '@nestjs/swagger';

export class DriverStatsResponseDto {
  @ApiProperty()
  rating: number;

  @ApiProperty()
  totalReviews: number;

  @ApiProperty()
  totalUpcomingRides: number;

  @ApiProperty()
  totalIncome: number;
}

export class EarningHistoryItemDto {
  @ApiProperty()
  rideId: string;

  @ApiProperty()
  scheduledAt: Date;

  @ApiProperty()
  completedAt: Date;

  @ApiProperty()
  actualFare: number;

  @ApiProperty()
  commissionAmount: number;

  @ApiProperty()
  earnings: number;

  @ApiProperty()
  pickupLocation: string;

  @ApiProperty()
  dropoffLocation: string;
}

export class EarningsHistoryResponseDto {
  @ApiProperty({ type: [EarningHistoryItemDto] })
  earnings: EarningHistoryItemDto[];

  @ApiProperty()
  totalEarnings: number;

  @ApiProperty()
  count: number;
}
