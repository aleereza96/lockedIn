import { ApiProperty, PartialType } from '@nestjs/swagger'
import { IsInt, Min, Max } from 'class-validator'
export class CreateEdgeDto {
	@ApiProperty() @IsInt() @Min(1) @Max(2147483647) fromTopicId: number
	@ApiProperty() @IsInt() @Min(1) @Max(2147483647) toTopicId: number
}
export class UpdateEdgeDto extends PartialType(CreateEdgeDto, {
	skipNullProperties: false
}) {}
export class EdgeResponseDto extends CreateEdgeDto {
	@ApiProperty() id: number
	@ApiProperty() createdAt: Date
	@ApiProperty() updatedAt: Date
}
