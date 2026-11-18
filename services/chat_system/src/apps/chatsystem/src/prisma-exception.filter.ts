// prisma-exception.filter.ts  
import { ExceptionFilter, Catch, ArgumentsHost, HttpStatus } from '@nestjs/common';  
import { Prisma } from '../../../generated/prisma/client'; // adjust to your generated path  

@Catch(Prisma.PrismaClientKnownRequestError)  
export class PrismaExceptionFilter implements ExceptionFilter {  
    catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {  
        const res = host.switchToHttp().getResponse();  
        const map: Record<string, [number, string]> = {  
            P2002: [HttpStatus.CONFLICT, 'Already exists'],  
            P2003: [HttpStatus.CONFLICT, 'Operation conflicts with related data'],  
            P2025: [HttpStatus.NOT_FOUND, 'Record not found'],  
        };  
        const [status, message] = map[exception.code] ?? [HttpStatus.SERVICE_UNAVAILABLE, 'Database temporarily unavailable'];  
        if (status >= 500) 
            console.error(`prisma ${exception.code}: ${exception.message}`);   
        res.status(status).json({ statusCode: status, message });  
    }  
}  