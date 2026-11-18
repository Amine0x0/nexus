import { ArgumentsHost, Catch, ExceptionFilter, BadRequestException } from '@nestjs/common';  
import { MulterError } from 'multer';  

@Catch(MulterError)  
export class MulterExceptionFilter implements ExceptionFilter {  
    catch(exception: MulterError, host: ArgumentsHost) {  
        const res = host.switchToHttp().getResponse();  

        const status = new BadRequestException(  
            exception.code === 'LIMIT_FILE_SIZE' ? 'File is too large' : 'Invalid upload',  
        ).getStatus();  
        res.status(status).json({ statusCode: status, message: 'Invalid upload' });  
    }  
}  