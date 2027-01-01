import { IsEmail, IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ForgotPasswordDto {
  @ApiProperty({ example: 'igor777samurai@gmail.com' })
  @IsEmail()
  email: string;

  @ApiProperty({
    example: 'recaptcha-token',
    description: 'Google reCAPTCHA v3 verification token',
  })
  @IsString()
  @IsNotEmpty()
  recaptchaToken: string;
}
