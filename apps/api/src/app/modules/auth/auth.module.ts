import { desktop } from '../../common/database/dialect'
import { BetaController, AdminBetaController } from './beta.controller'
import { APP_GUARD } from '@nestjs/core'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { PermissionsGuard } from '../permissions/guards/permissions.guard'
import { Module } from '@nestjs/common'
import { AuthService } from './services/auth.service'
import { AuthController } from './auth.controller'
import { UsersModule } from '../users/users.module'
import { PassportModule } from '@nestjs/passport'
import { JwtModule } from '@nestjs/jwt'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { LocalStrategy } from './strategies/local.strategy'
import { JwtStrategy } from './strategies/jwt.strategy'
import { AccountRecoveryService } from './services/account-recovery.service'
import { AuthMailService } from './services/auth-mail.service'
import { AuthThrottleGuard } from './guards/auth-throttle.guard'
import { TokenService } from './services/token.service'

@Module({
	imports: [
		UsersModule,
		PassportModule,
		JwtModule.registerAsync({
			imports: [ConfigModule],
			useFactory: (config: ConfigService) => ({
				secret: config.get('auth.tokenSecret'),
				signOptions: {
					expiresIn: config.get('auth.accessTokenExpiresIn')
				}
			}),
			inject: [ConfigService]
		})
	],
	controllers: [
		AuthController,
		...(desktop ? [] : [BetaController, AdminBetaController])
	],
	providers: [
		AuthService,
		AccountRecoveryService,
		AuthMailService,
		AuthThrottleGuard,
		LocalStrategy,
		JwtStrategy,
		TokenService,
		{ provide: APP_GUARD, useClass: JwtAuthGuard },
		{ provide: APP_GUARD, useClass: PermissionsGuard }
	],
	exports: [AuthService, LocalStrategy, JwtStrategy]
})
export class AuthModule {}
