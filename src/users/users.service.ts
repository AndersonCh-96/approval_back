import {
  Injectable,
  NotFoundException,
  forwardRef,
  Inject,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from './entities/user.entity';
import { Role } from '../roles/entities/role.entity';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class UsersService {

  private readonly wpUrl= process.env.WORDPRESS_URL;
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    // @InjectRepository(Role)
    // private readonly roleRepository: Repository<Role>,
    private readonly httpService:HttpService
  ) {}



  async validateTokenWithWP(token: string): Promise<any> {
    const validateUrl = `${this.wpUrl}/wp-json/jwt-auth/v1/token/validate`;
    const userUrl = `${this.wpUrl}/wp-json/wp/v2/users/me?context=edit`;

    try {
      const validateResponse = await firstValueFrom(
        this.httpService.post(
          validateUrl,
          {},
          {
            headers: { Authorization: `Bearer ${token}` },
          },
        ),
      );



      if (!validateResponse.data || validateResponse.data.code !== 'jwt_auth_valid_token') {
        throw new UnauthorizedException('Token inválido por parte de WordPress');
      }

      const userResponse = await firstValueFrom(
        this.httpService.get(userUrl, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      );

      return { user: userResponse.data };
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      throw new UnauthorizedException('No se pudo validar el token con la Intranet');
    }
  }

  async syncUser(wpUserData: any, customData: { roles: string[]; jefeId: number | null }) {
    const userId = wpUserData.user.id;

    let user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      user = new User();
      user.id = userId;
      user.password = await bcrypt.hash(`wp_sync_${userId}`, 10);
    }

    user.email = wpUserData.user.email;
    user.displayName = wpUserData.user.name || wpUserData.user.display_name;
    user.role = customData.roles && customData.roles.length > 0 ? customData.roles : ['subscriber'];

    if (customData.jefeId) {
      const bossExists = await this.userRepository.findOne({ where: { id: customData.jefeId } });
      user.bossId = bossExists ? customData.jefeId : null;
    } else if (!user.bossId) {
      user.bossId = null;
    }

    return await this.userRepository.save(user);
  }

  async syncAllUsers(token: string): Promise<{ synced: number; bossLinked: number; errors: string[] }> {
    const errors: string[] = [];
    let synced = 0;
    let bossLinked = 0;
    let page = 1;
    let hasMore = true;
    const wpBossField = process.env.WP_BOSS_FIELD || 'jefe_inmediato_id';
    const allWpUsers: any[] = [];

    while (hasMore) {
      try {
        const response = await firstValueFrom(
          this.httpService.get(`${this.wpUrl}/wp-json/wp/v2/users`, {
            headers: { Authorization: `Bearer ${token}` },
            params: {
              per_page: 100,
              page,
              context: 'edit',
            },
          }),
        );

        const wpUsers: any[] = response.data;
        allWpUsers.push(...wpUsers);

        for (const wpUser of wpUsers) {
          try {
            let user = await this.userRepository.findOne({ where: { id: wpUser.id } });

            if (!user) {
              user = new User();
              user.id = wpUser.id;
              user.password = await bcrypt.hash(`wp_sync_${wpUser.id}`, 10);
            }

            user.email = wpUser.email;
            user.displayName = wpUser.name;
            user.role = wpUser.roles && wpUser.roles.length > 0 ? wpUser.roles : ['subscriber'];

            await this.userRepository.save(user);
            synced++;
          } catch (err) {
            errors.push(`User ${wpUser.id} (${wpUser.name}): ${err.message}`);
          }
        }

        const totalPages = parseInt(response.headers['x-wp-totalpages'] || '1', 10);
        hasMore = page < totalPages;
        page++;
      } catch (err) {
        errors.push(`Page ${page}: ${err.message}`);
        hasMore = false;
      }
    }

    for (const wpUser of allWpUsers) {
      const bossWpId = wpUser.meta?.[wpBossField]
        || wpUser.acf?.[wpBossField]
        || wpUser[wpBossField];

      if (bossWpId) {
        const bossId = typeof bossWpId === 'string' ? parseInt(bossWpId, 10) : bossWpId;
        const bossExists = await this.userRepository.findOne({ where: { id: bossId } });
        if (bossExists) {
          await this.userRepository.update(wpUser.id, { bossId });
          bossLinked++;
        }
      }
    }

    return { synced, bossLinked, errors };
  }


  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { email },
      relations: ['role', 'boss'],
    });
  }

   async findById(id: any): Promise<User | null> {
     return this.userRepository.findOne({
       where: { id },
       relations: ['boss'],
     });
   }


  async findAll(): Promise<User[]> {
    return this.userRepository.find({
      relations: ['role', 'boss'],
    });
  }

  async findSubordinates(bossId: number): Promise<User[]> {
    return this.userRepository.find({
      where: { bossId },
      relations: ['role'],
    });
  }

  // async create(data: {
  //   name: string;
  //   email: string;
  //   password: string;
  //   roleId?: string;
  //   bossId?: string;
  //   availableVacationDays?: number;
  // }): Promise<User> {
  //   const user = this.userRepository.create(data);
  //   return this.userRepository.save(user);
  // }

  // async findOrCreateRole(name: string): Promise<Role> {
  //   let role = await this.roleRepository.findOne({ where: { name } });
  //   if (!role) {
  //     role = this.roleRepository.create({ name });
  //     role = await this.roleRepository.save(role);
  //   }
  //   return role;
  // }

  // async updateVacationDays(userId: string, days: number): Promise<User> {
  //   const user = await this.findById(userId);
  //   if (!user) {
  //     throw new NotFoundException('User not found');
  //   }
  //   // user.availableVacationDays = days;
  //   return this.userRepository.save(user);
  // }

  // async decrementVacationDays(userId: string, days: number): Promise<User> {
  //   const user = await this.findById(userId);
  //   if (!user) {
  //     throw new NotFoundException('User not found');
  //   }
  //   if (user.availableVacationDays < days) {
  //     throw new Error('Insufficient vacation days');
  //   }
  //   user.availableVacationDays -= days;
  //   return this.userRepository.save(user);
  // }

  async update(id: string, data: {
    name?: string;
    email?: string;
    password?: string;
    roleId?: string;
    bossId?: string;
    availableVacationDays?: number;
  }): Promise<User> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    console.log('Updating user with data:', data);
    if (data.name !== undefined) user.displayName = data.name;
    if (data.email !== undefined) user.email = data.email;
    if (data.password !== undefined) {
      user.password = await bcrypt.hash(data.password, 10);
    }
    // if (data.roleId !== undefined) user.roleId = data.roleId;
    // if (data.bossId !== undefined) user.bossId = data.bossId;
    if (data.availableVacationDays !== undefined) {
      // user.availableVacationDays = data.availableVacationDays;
    }

    return this.userRepository.save(user);
  }

  async remove(id: string): Promise<void> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    await this.userRepository.remove(user);
  }
}