import {
	ExceptionFilter,
	Catch,
	ArgumentsHost,
	HttpException
} from '@nestjs/common'
import { Request, Response } from 'express'
import { LoggerService } from '../logger/logger.service'
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
	constructor(private readonly logger: LoggerService) {}
	catch(exception: unknown, host: ArgumentsHost) {
		const ctx = host.switchToHttp()
		const request = ctx.getRequest<Request>()
		const response = ctx.getResponse<Response>()
		const status =
			exception instanceof HttpException ? exception.getStatus() : 500
		const details =
			exception instanceof HttpException ? exception.getResponse() : null
		const message =
			status === 500
				? 'Internal server error'
				: typeof details === 'string'
					? details
					: ((details as { message?: unknown })?.message ?? 'An error occurred')
		// Never record request bodies, headers, query strings, or credentials.
		if (status >= 500)
			this.logger.error(
				`HTTP ${status} ${request.method} ${request.path}`,
				undefined,
				'HTTP'
			)
		else
			this.logger.warn(
				`HTTP ${status} ${request.method} ${request.path}`,
				'HTTP'
			)
		response.status(status).json({
			statusCode: status,
			message,
			timestamp: new Date().toISOString(),
			path: request.path
		})
	}
}
