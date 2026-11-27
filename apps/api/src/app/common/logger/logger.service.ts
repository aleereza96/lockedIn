import {
	Injectable,
	LoggerService as NestLoggerService,
	OnApplicationShutdown
} from '@nestjs/common'
import { createLogger, format, transports } from 'winston'
@Injectable()
export class LoggerService implements NestLoggerService, OnApplicationShutdown {
	private readonly logger = createLogger({
		level: process.env.LOG_LEVEL ?? 'info',
		format: format.combine(
			format.timestamp(),
			format.errors({ stack: true }),
			format.json()
		),
		transports: [new transports.Console()]
	})
	log(message: unknown, context?: string) {
		this.logger.info(
			message instanceof Error ? message.message : String(message),
			{ context }
		)
	}
	error(message: unknown, trace?: string, context?: string) {
		this.logger.error(
			message instanceof Error ? message.message : String(message),
			{ stack: trace, context }
		)
	}
	warn(message: unknown, context?: string) {
		this.logger.warn(String(message), { context })
	}
	debug(message: unknown, context?: string) {
		this.logger.debug(String(message), { context })
	}
	verbose(message: unknown, context?: string) {
		this.logger.verbose(String(message), { context })
	}
	logError(message: string) {
		this.error(message)
	}
	logInfo(message: string) {
		this.log(message)
	}
	logWarn(message: string) {
		this.warn(message)
	}
	logDebug(message: string) {
		this.debug(message)
	}
	onApplicationShutdown() {
		this.logger.close()
	}
}
