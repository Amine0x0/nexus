import { ArgumentsHost, Catch, ExceptionFilter, BadRequestException } from '@nestjs/common';  
import { MulterError } from 'multer';  

@Catch(MulterError)  
export class MulterExceptionFilter implements ExceptionFilter {  
    catch(exception: MulterError, host: ArgumentsHost) {  
        const res = host.switchToHttp().getResponse();  

        const msg = exception.code === 'LIMIT_FILE_SIZE'
            ? 'File exceeds the 100 MB limit'
            : exception.code === 'LIMIT_FILE_COUNT' || exception.code === 'LIMIT_UNEXPECTED_FILE'
                ? 'A message can contain at most 5 files'
                : 'Invalid upload';
        const status = new BadRequestException(msg).getStatus();
        res.status(status).json({ statusCode: status, message: msg });  
    }  
}  