import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsInt, Min, Max, ValidateIf } from 'class-validator'
import {
	CreateTopicDto,
	UpdateTopicDto,
	TopicResponseDto
} from './user-topic.dto'
export class CreateTopicAdminDto extends CreateTopicDto {
	@ApiProperty() @IsInt() @Min(1) @Max(2147483647) userId: number
}
export class UpdateTopicAdminDto extends UpdateTopicDto {
	@ApiPropertyOptional({
		description: 'Ownership cannot change; if supplied must match current owner'
	})
	@ValidateIf((_object, value) => value !== undefined)
	@IsInt()
	@Min(1)
	@Max(2147483647)
	userId?: number
}
export class TopicResponseAdminDto extends TopicResponseDto {
	@ApiProperty() userId: number
	@ApiProperty() updatedAt: Date
}
