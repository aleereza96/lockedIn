import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { databaseOptions } from './options'
@Module({
	imports: [
		TypeOrmModule.forRootAsync({
			useFactory: () => databaseOptions(process.env)
		})
	],
	exports: [TypeOrmModule]
})
export class DatabaseModule {}
