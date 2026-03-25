import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsOptional, IsUUID, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class DesignationPermissionItemDto {
  @ApiProperty()
  @IsUUID()
  menuId: string;

  @ApiProperty()
  @IsUUID()
  permissionId: string;

  @ApiProperty()
  @IsBoolean()
  status: boolean;
}

export class UpdateDesignationPermissionsDto {
  @ApiProperty({ type: [DesignationPermissionItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DesignationPermissionItemDto)
  permissions: DesignationPermissionItemDto[];

  @IsOptional()
  updatedBy?: string;
}
