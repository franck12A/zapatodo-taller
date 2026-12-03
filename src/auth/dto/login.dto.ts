import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @IsEmail({}, { message: 'email debe ser un email válido' })
  @MaxLength(254)
  email!: string;

  @IsString()
  @MinLength(1, { message: 'password no puede estar vacío' })
  @MaxLength(128)
  password!: string;
}
