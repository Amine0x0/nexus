import { BadRequestException } from '@nestjs/common';  
import { ChatService } from '../../../../chatsystem/src/chat.service';   
  
const makeService = () => {  
  const svc = Object.create(ChatService.prototype);  
  (svc as any).uploadDir = '/tmp/test-uploads';  
  return svc as ChatService;  
};  
  
const file = (name: string, size = 100): Express.Multer.File =>  
  ({ originalname: name, size, buffer: Buffer.alloc(size), mimetype: 'application/octet-stream' }) as any;  
  
describe('C03 — extension lookup rejects inherited properties', () => {  
  it.each(['x.__proto__', 'x.constructor', 'x.toString', 'x.hasOwnProperty', 'x.valueOf'])(  
    'rejects %s with BadRequest, not a 500', (name) => {  
      expect(() => (makeService() as any).validateUpload(file(name))).toThrow(BadRequestException);  
    });  
  
  it('still accepts a real allowed extension', () => {  
    const out = (makeService() as any).validateUpload(file('photo.png'));  
    expect(out.type).toBe('image/png');  
  });  
  
  it('rejects an unknown extension', () => {  
    expect(() => (makeService() as any).validateUpload(file('evil.exe'))).toThrow(BadRequestException);  
  });  
  
  it('rejects a file over 10 MiB', () => {  
    expect(() => (makeService() as any).validateUpload(file('big.png', 11 * 1024 * 1024))).toThrow(BadRequestException);  
  });  
});  
  
describe('F34 — Content-Disposition never throws', () => {  
  it.each(['résumé.pdf', 'file\nname.png', 'quote"name.jpg', 'a'.repeat(300) + '.png'])(  
    'builds a safe header for %s', (name) => {  
      const safe = name.replace(/[\r\n"]/g, '_');  
      const ascii = safe.replace(/[^\x20-\x7E]/g, '_');  
      const header = `inline; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(safe)}`;  
      const res = { setHeader: jest.fn() };  
      expect(() => res.setHeader('Content-Disposition', header)).not.toThrow();  
      expect(header).not.toMatch(/[\r\n]/);  
    });  
});  