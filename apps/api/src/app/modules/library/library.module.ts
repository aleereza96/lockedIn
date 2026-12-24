import {
	Body,
	Controller,
	Get,
	Module,
	Param,
	ParseUUIDPipe,
	Post,
	Put,
	Query,
	Request,
	UsePipes,
	ValidationPipe
} from '@nestjs/common'
import {
	ArrayMaxSize,
	IsArray,
	IsBoolean,
	IsDateString,
	IsIn,
	IsInt,
	IsOptional,
	IsString,
	IsUUID,
	Matches,
	Max,
	MaxLength,
	Min,
	ValidateNested
} from 'class-validator'
import { Type } from 'class-transformer'
import { LibraryService } from './library.service'

class Source {
	@IsOptional() @IsUUID() id?: string
	@IsString() @MaxLength(2048) url: string
	@IsOptional() @IsString() @MaxLength(200) title?: string
}
export class Note {
	@IsString() @MaxLength(100000) @Matches(/\S/) body: string
	@IsOptional() @IsString() @MaxLength(200) title?: string
	@IsOptional() @IsInt() @Min(1) @Max(2147483647) topicId?: number
	@IsArray()
	@ArrayMaxSize(20)
	@ValidateNested({ each: true })
	@Type(() => Source)
	sources: Source[]
	@IsOptional() @IsString() @MaxLength(64) revision?: string
}
class Bookmark {
	@IsBoolean() saved: boolean
}
export class Filters {
	@IsOptional() @IsString() @MaxLength(200) q?: string
	@IsOptional() @IsIn(['note', 'braindump', 'reflection']) kind?: string
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	@Max(2147483647)
	topic?: number
	@IsOptional() @IsDateString() from?: string
	@IsOptional() @IsDateString() until?: string
	@IsOptional() @IsIn(['1']) saved?: string
	@IsOptional() @IsIn(['oldest', 'newest']) sort?: string
	@IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(1000000) page?: number
}
type Account = { user: { id: number } }
@Controller('library')
@UsePipes(
	new ValidationPipe({
		transform: true,
		whitelist: true,
		forbidNonWhitelisted: true
	})
)
class LibraryController {
	constructor(private readonly library: LibraryService) {}
	@Get() list(@Request() req: Account, @Query() filters: Filters) {
		return this.library.list(req.user.id, filters)
	}
	@Get(':id') get(
		@Request() req: Account,
		@Param('id', ParseUUIDPipe) id: string
	) {
		return this.library.get(req.user.id, id)
	}
	@Post() create(@Request() req: Account, @Body() note: Note) {
		return this.library.save(req.user.id, note)
	}
	@Put(':id') update(
		@Request() req: Account,
		@Param('id', ParseUUIDPipe) id: string,
		@Body() note: Note
	) {
		return this.library.save(req.user.id, note, id)
	}
	@Put(':id/bookmark') bookmark(
		@Request() req: Account,
		@Param('id', ParseUUIDPipe) id: string,
		@Body() input: Bookmark
	) {
		return this.library.bookmark(req.user.id, id, input.saved)
	}
}
@Module({ controllers: [LibraryController], providers: [LibraryService] })
export class LibraryModule {}
