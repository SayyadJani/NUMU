import { IsString, IsOptional, IsBoolean, IsInt, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class AutosaveAnswerDto {
  @ApiPropertyOptional({ description: 'Problem unique slug (for CODING questions)' })
  @IsOptional()
  @IsString()
  problemSlug?: string;

  @ApiPropertyOptional({ description: 'Current code buffer (for CODING questions)' })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiPropertyOptional({ description: 'Programming language identifier (for CODING questions)' })
  @IsOptional()
  @IsString()
  language?: string;

  @ApiPropertyOptional({ description: 'MCQ question ID (for MCQ / HYBRID questions)' })
  @IsOptional()
  @IsString()
  mcqId?: string;

  @ApiPropertyOptional({ description: 'Selected 0-based option index for MCQ, or null to clear' })
  @IsOptional()
  @IsInt()
  @Min(0)
  selectedOptionIndex?: number | null;

  @ApiPropertyOptional({ description: 'Mark for review flag' })
  @IsOptional()
  @IsBoolean()
  isMarkedForReview?: boolean;

  @ApiPropertyOptional({ description: 'Current question index in test' })
  @IsOptional()
  @IsInt()
  @Min(0)
  currentQuestionIndex?: number;

  @ApiPropertyOptional({ description: 'Time spent on this question in seconds' })
  @IsOptional()
  @IsInt()
  @Min(0)
  timeSpentSeconds?: number;
}
