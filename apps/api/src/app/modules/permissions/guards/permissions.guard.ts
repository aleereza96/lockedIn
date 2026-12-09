import { Reflector } from '@nestjs/core'
import {
	Injectable,
	CanActivate,
	ExecutionContext,
	ForbiddenException
} from '@nestjs/common'
import { hasPermissions } from '../has-permissions'

@Injectable()
export class PermissionsGuard implements CanActivate {
	constructor(private reflector: Reflector) {}

	canActivate(context: ExecutionContext): boolean {
		const permissions = this.reflector.getAllAndOverride<string[]>(
			'permissions',
			[context.getHandler(), context.getClass()]
		)
		if (!permissions?.length) {
			return true
		}

		const { user } = context.switchToHttp().getRequest()
		const hasAccess = hasPermissions(user, permissions)
		if (!hasAccess) {
			throw new ForbiddenException('Access Denied')
		}
		return hasAccess
	}
}
