import { Module } from '@nestjs/common'
import {
	AdminFeaturesController,
	FeaturesController
} from './features.controller'
import { FeaturesService } from './features.service'

@Module({
	controllers: [AdminFeaturesController, FeaturesController],
	providers: [FeaturesService],
	exports: [FeaturesService]
})
export class FeaturesModule {}
