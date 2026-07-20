import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  HttpCode,
  HttpStatus,
  UnauthorizedException,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RoleName } from '../enums/role-name.enum';
import { Public } from 'src/auth/decorators/public.decorator';

@Controller('users')
// @UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}


  //PRuebas

@Public()
@Post('sync')
  async authenticateAndSync(
    
    @Body('token') token: string,
    @Body('user_roles') roles: string[],
    @Body('jefe_inmediato_id') jefeId: number | null,
  ) {

    console.log("LLLEaga", token)
    if (!token) {
      throw new UnauthorizedException('El token es requerido');
    }

    // Paso 1: Validar contra la URL de WordPress
    const wpTokenData = await this.usersService.validateTokenWithWP(token);

    console.log("wp",wpTokenData)
    console.log("roles", roles)
    console.log("jefe", jefeId)
    // Paso 2: Sincronizar en PostgreSQL utilizando los datos combinados
     const synchronizedUser = await this.usersService.syncUser(wpTokenData, { roles, jefeId });

    return {
      message: 'Sincronización exitosa con WordPress',
       user: synchronizedUser,
    };
  }


  //Fin pruebas

@Public()
@Post('sync-all')
async syncAllUsers(@Body('token') token: string) {
  if (!token) {
    throw new UnauthorizedException('El token de administrador es requerido');
  }
  return this.usersService.syncAllUsers(token);
}
  

  @Get()
  @Roles(RoleName.ADMIN, RoleName.RRHH)
  findAll() {
    return this.usersService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.usersService.findById(id);
  }

  // @Post()
  // @Roles(RoleName.ADMIN)
  // create(@Body() createUserDto: CreateUserDto) {
  //   return this.usersService.create(createUserDto);
  // }

  @Patch(':id')
  @Roles(RoleName.ADMIN)
  update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.usersService.update(id, updateUserDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Roles(RoleName.ADMIN)
  remove(@Param('id') id: string) {
    return this.usersService.remove(id);
  }

  @Get(':id/subordinates')
  @Roles(RoleName.ADMIN, RoleName.RRHH, RoleName.GERENTE)
  getSubordinates(@Param('id') id: number) {
    return this.usersService.findSubordinates(id);
  }
}