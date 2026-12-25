import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
    IsInt,
    IsOptional,
    IsString,
    Length,
    Matches,
    MaxLength,
    Min,
} from 'class-validator';

export class UpdateProfileDto {
    @ApiProperty({
        example: 'vlad_dev17',
        minLength: 6,
        maxLength: 30,
        description: 'Latin letters, digits, _ and - (6..30 chars)',
    })
    @IsString()
    @Length(6, 30, {
        message: 'Username must be between 6 and 30 characters',
    })
    @Matches(/^[a-zA-Z0-9_-]+$/, {
        message:
            'Username can only contain Latin letters, digits, underscores and hyphens',
    })
    username: string;

    @ApiProperty({
        example: 'Vladislav',
        minLength: 1,
        maxLength: 50,
        description: 'Latin and Russian letters (1..50 chars)',
    })
    @IsString()
    @Length(1, 50, {
        message: 'First name must be between 1 and 50 characters',
    })
    @Matches(/^[a-zA-Zа-яА-ЯёЁ]+$/, {
        message: 'First name can only contain Latin and Russian letters',
    })
    firstName: string;

    @ApiProperty({
        example: 'Lapusta',
        minLength: 1,
        maxLength: 50,
        description: 'Latin and Russian letters (1..50 chars)',
    })
    @IsString()
    @Length(1, 50, {
        message: 'Last name must be between 1 and 50 characters',
    })
    @Matches(/^[a-zA-Zа-яА-ЯёЁ]+$/, {
        message: 'Last name can only contain Latin and Russian letters',
    })
    lastName: string;

    @ApiPropertyOptional({
        example: '2000-05-20',
        nullable: true,
        description: 'Date of birth in YYYY-MM-DD format (user must be 13+)',
    })
    @IsOptional()
    @IsString()
    @Matches(/^\d{4}-\d{2}-\d{2}$/, {
        message: 'Date of birth must be in YYYY-MM-DD format',
    })
    dateOfBirth?: string | null;

    @ApiPropertyOptional({ example: 1, nullable: true })
    @IsOptional()
    @IsInt()
    @Min(1)
    countryId?: number | null;

    @ApiPropertyOptional({ example: 2, nullable: true })
    @IsOptional()
    @IsInt()
    @Min(1)
    cityId?: number | null;

    @ApiPropertyOptional({
        example: 'Backend Node.js / NestJS developer',
        maxLength: 200,
        nullable: true,
    })
    @IsOptional()
    @IsString()
    @MaxLength(200, {
        message: 'About me must not exceed 200 characters',
    })
    aboutMe?: string | null;
}

export class ProfileLocationDto {
    @ApiProperty({ example: 1 })
    id: number;

    @ApiProperty({ example: 'Belarus' })
    name: string;
}

export class MyProfileResponseDto {
    @ApiProperty({ example: 5 })
    id: number;

    @ApiProperty({ example: 'vlad_dev17', nullable: true })
    username: string | null;

    @ApiProperty({ example: 'Vladislav', nullable: true })
    firstName: string | null;

    @ApiProperty({ example: 'Lapusta', nullable: true })
    lastName: string | null;

    @ApiProperty({ example: '2000-05-20', nullable: true })
    dateOfBirth: string | null;

    @ApiProperty({ type: ProfileLocationDto, nullable: true })
    country: ProfileLocationDto | null;

    @ApiProperty({ type: ProfileLocationDto, nullable: true })
    city: ProfileLocationDto | null;

    @ApiProperty({ example: 'Backend developer', nullable: true })
    aboutMe: string | null;

    @ApiProperty({ example: 'https://.../avatars/uuid.jpg', nullable: true })
    avatarUrl: string | null;
}

export class PublicProfileResponseDto {
    @ApiProperty({ example: 5 })
    id: number;

    @ApiProperty({ example: 'vlad_dev17', nullable: true })
    username: string | null;

    @ApiProperty({ example: 'Vladislav', nullable: true })
    firstName: string | null;

    @ApiProperty({ example: 'Lapusta', nullable: true })
    lastName: string | null;

    @ApiProperty({ example: 'Backend developer', nullable: true })
    aboutMe: string | null;

    @ApiProperty({ example: 'https://.../avatars/uuid.jpg', nullable: true })
    avatarUrl: string | null;

    @ApiProperty({ example: 12 })
    publicationsCount: number;

    @ApiProperty({ example: 0 })
    followersCount: number;

    @ApiProperty({ example: 0 })
    followingCount: number;
}

export class AvatarResponseDto {
    @ApiProperty({ example: 'https://.../avatars/uuid.jpg' })
    avatarUrl: string;
}