/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Currency } from '../../../shared/enums/currency.enum';
import { DistanceUnit, TemperatureUnit } from '../../../shared/enums/global-parameters.enum';
import { Timezone } from '../../../shared/enums/timezone.enum';
import { UpdateGlobalParameterDto } from '../dto/global-parameter.dto';
import { GlobalParameter } from '../entities/global-parameter.entity';

export interface IGlobalParametersService {
  getGlobalParameters(): Promise<GlobalParameter>;
  updateGlobalParameters(updateDto: UpdateGlobalParameterDto): Promise<GlobalParameter>;
  updateCurrency(currency: Currency): Promise<GlobalParameter>;
  updateDistanceUnit(unit: DistanceUnit): Promise<GlobalParameter>;
  updateTemperatureUnit(unit: TemperatureUnit): Promise<GlobalParameter>;
  updateTimezone(timezone: Timezone): Promise<GlobalParameter>;
}