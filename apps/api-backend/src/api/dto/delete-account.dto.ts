import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty } from 'class-validator';

export class DeleteAccountByEmailDto {
    @ApiProperty({
        description: 'Email of the account to delete',
        example: 'test@example.com',
    })
    @IsNotEmpty()
    @IsEmail()
    email: string;
}