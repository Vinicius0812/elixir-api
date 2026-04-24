import { IsEmail, IsString, Matches, MinLength } from 'class-validator';

const STRONG_PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/;

export class RegisterDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  @Matches(STRONG_PASSWORD_REGEX, {
    message:
      'password must contain uppercase, lowercase, number, and special character',
  })
  password: string;
}
