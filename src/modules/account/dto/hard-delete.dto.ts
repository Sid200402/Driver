import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class HardDeleteAccountDto {
  @ApiProperty({ description: 'Reason for permanent deletion', example: 'User requested account deletion' })
  @IsNotEmpty()
  @IsString()
  reason: string;

  @ApiProperty({ description: 'Additional notes', required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}
