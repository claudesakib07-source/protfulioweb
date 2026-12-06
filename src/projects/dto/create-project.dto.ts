import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { CATEGORIES, Category } from '../project.entity';

export class CreateProjectDto {
  @IsString() @IsNotEmpty() @MaxLength(120)
  title: string;

  @IsString() @IsNotEmpty() @MaxLength(120)
  client: string;

  @IsIn(CATEGORIES)
  category: Category;

  @IsString() @IsNotEmpty() @MaxLength(10)
  year: string;

  /** Video link. Leave empty when uploading a video file instead. */
  @IsOptional() @IsString() @MaxLength(500)
  video?: string;

  @IsOptional() @IsString() @MaxLength(500)
  thumb?: string;
}
