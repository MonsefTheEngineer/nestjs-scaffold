import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { UsersService } from './users.service';
import { PrismaService } from '@/database/prisma.service';
import * as hashUtil from '@/common/utils/hash.util';

jest.mock('@/common/utils/hash.util');

const selectFields = {
  id: true,
  email: true,
  role: true,
  createdAt: true,
  updatedAt: true,
  password: false,
  hashedRefreshToken: false,
};

const mockUser = {
  id: 'uuid-1',
  email: 'test@example.com',
  role: 'USER',
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockPrismaService = {
  user: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
};

describe('UsersService', () => {
  let service: UsersService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [UsersService, { provide: PrismaService, useValue: mockPrismaService }],
    }).compile();

    service = module.get<UsersService>(UsersService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return an array of users', async () => {
      mockPrismaService.user.findMany.mockResolvedValue([mockUser]);

      const result = await service.findAll();

      expect(result).toEqual([mockUser]);
      expect(mockPrismaService.user.findMany).toHaveBeenCalledWith({ select: selectFields });
    });
  });

  describe('findById', () => {
    it('should return a user', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      const result = await service.findById('uuid-1');

      expect(result).toEqual(mockUser);
    });

    it('should throw NotFoundException if user not found', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(service.findById('uuid-1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update and return the user', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      mockPrismaService.user.update.mockResolvedValue({
        ...mockUser,
        email: 'updated@example.com',
      });

      const result = await service.update('uuid-1', { email: 'updated@example.com' });

      expect(result.email).toBe('updated@example.com');
    });

    it('should hash password when updating', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      mockPrismaService.user.update.mockResolvedValue(mockUser);
      (hashUtil.hashData as jest.Mock).mockResolvedValue('hashed-new-password');

      await service.update('uuid-1', { password: 'newpassword123' });

      expect(hashUtil.hashData).toHaveBeenCalledWith('newpassword123');
      expect(mockPrismaService.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ password: 'hashed-new-password' }),
        }),
      );
    });
  });

  describe('remove', () => {
    it('should delete the user', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      mockPrismaService.user.delete.mockResolvedValue(mockUser);

      await service.remove('uuid-1');

      expect(mockPrismaService.user.delete).toHaveBeenCalledWith({ where: { id: 'uuid-1' } });
    });

    it('should throw NotFoundException if user not found', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(service.remove('uuid-1')).rejects.toThrow(NotFoundException);
    });
  });
});
