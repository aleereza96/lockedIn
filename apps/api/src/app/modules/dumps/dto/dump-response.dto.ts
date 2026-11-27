import { ApiProperty } from '@nestjs/swagger'
import { DumpType } from '../dumps.types'
export class DumpItemResponseDto {
	@ApiProperty() id: number
	@ApiProperty() sessionId: number
	@ApiProperty() userId: number
	@ApiProperty() body: string
	@ApiProperty({ enum: DumpType }) type: DumpType
	@ApiProperty() createdAt: Date
	@ApiProperty() updatedAt: Date
}
export class SavedDumpItemResponseDto {
	@ApiProperty() id: number
	@ApiProperty() sessionId: number
	@ApiProperty() body: string
	@ApiProperty({ enum: [DumpType.SAVE] }) type: DumpType.SAVE
	@ApiProperty() createdAt: Date
}
export class SessionDumpResponseDto {
	@ApiProperty() sessionId: number
	@ApiProperty({ type: [SavedDumpItemResponseDto] })
	items: SavedDumpItemResponseDto[]
}
