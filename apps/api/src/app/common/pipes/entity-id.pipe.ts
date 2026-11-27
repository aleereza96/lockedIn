import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common'
@Injectable()
export class EntityIdPipe implements PipeTransform<string, number> {
	transform(value: string): number {
		const id = Number(value)
		if (
			!/^[1-9]\d*$/.test(value) ||
			!Number.isSafeInteger(id) ||
			id > 2147483647
		)
			throw new BadRequestException('ID must be a positive 32-bit integer')
		return id
	}
}
