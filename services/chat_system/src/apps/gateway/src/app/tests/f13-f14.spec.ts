import { ConflictException, NotFoundException } from '@nestjs/common';  
import { SocialService } from '../../../../chatsystem/src/social.service';   
  
const makeService = (prisma: any) => {  
  const svc = Object.create(SocialService.prototype);  
  (svc as any).prisma = prisma;  
  (svc as any).uid = jest.fn().mockResolvedValue(1n);  
  (svc as any).notify = jest.fn().mockResolvedValue(undefined);  
  (svc as any).blockedEitherWay = jest.fn().mockResolvedValue(false);  
  (svc as any).chat = { addFriend: jest.fn().mockResolvedValue(undefined) };  
  return svc as SocialService;  
};  
  
const pending = { requestId: 5n, fromId: 2n, toId: 1n, status: 'PENDING' };  
  
describe('F14 — conditional status updates', () => {  
  it('happy path: accept updates a PENDING request', async () => {  
    const prisma = { friendRequest: {  
      findFirst: jest.fn().mockResolvedValue(pending),  
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),  
    }};  
    const svc = makeService(prisma);  
    await expect(svc.acceptFriendRequest('me', '5')).resolves.toBeDefined();  
    expect(prisma.friendRequest.updateMany).toHaveBeenCalledWith(  
      expect.objectContaining({ where: expect.objectContaining({ status: 'PENDING' }) }));  
  });  
  
  it.each(['cancelFriendRequest', 'acceptFriendRequest', 'declineFriendRequest'] as const)(  
    '%s returns 409 when the request was resolved concurrently', async (method) => {  
      const prisma = { friendRequest: {  
        findFirst: jest.fn().mockResolvedValue(pending),  
        updateMany: jest.fn().mockResolvedValue({ count: 0 }),   // lost the race  
      }};  
      const svc = makeService(prisma);  
      await expect((svc as any)[method]('me', '5')).rejects.toThrow(ConflictException);  
    });  
  
  it('returns 404 when no pending request exists', async () => {  
    const prisma = { friendRequest: { findFirst: jest.fn().mockResolvedValue(null) } };  
    const svc = makeService(prisma);  
    await expect(svc.acceptFriendRequest('me', '5')).rejects.toThrow(NotFoundException);  
  });  
});  