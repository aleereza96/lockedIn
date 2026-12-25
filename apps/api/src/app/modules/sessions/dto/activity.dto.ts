import { ApiProperty } from '@nestjs/swagger'
import { IsTimeZone } from 'class-validator'

export class ActivityQueryDto {
	@ApiProperty({ example: 'Asia/Tehran' })
	@IsTimeZone()
	timeZone: string
}

export class ActivityDto {
	@ApiProperty() timeZone: string
	@ApiProperty() from: string
	@ApiProperty() through: string
	@ApiProperty({
		type: [Number],
		description:
			'Seconds per local start date, from Monday through today inclusive'
	})
	seconds: number[]
	@ApiProperty({
		type: [Number],
		description: 'Auto-closed session count per local start date'
	})
	unfinished: number[]
}
