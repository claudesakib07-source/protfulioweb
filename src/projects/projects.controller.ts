import {
  BadRequestException, Body, Req, Controller, Delete, Get, HttpCode, Param, Patch, Post, Put,
  UploadedFiles, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { randomUUID } from 'crypto';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { Request } from 'express';
import { AdminGuard } from '../auth/admin.guard';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { ProjectsService } from './projects.service';

type RejectableRequest = Request & { rejectedFile?: string };
type Uploads = { videoFile?: Express.Multer.File[]; thumbFile?: Express.Multer.File[] };

const VIDEO_EXT = ['.mp4', '.webm', '.mov', '.m4v'];
const IMAGE_EXT = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];

const uploadInterceptor = FileFieldsInterceptor(
  [{ name: 'videoFile', maxCount: 1 }, { name: 'thumbFile', maxCount: 1 }],
  {
    storage: diskStorage({
      destination: join(process.cwd(), 'uploads'),
      filename: (_req, file, cb) => cb(null, `${randomUUID()}${extname(file.originalname).toLowerCase()}`),
    }),
    limits: { fileSize: (Number(process.env.MAX_UPLOAD_MB) || 500) * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
      const ext = extname(file.originalname).toLowerCase();
      const ok = file.fieldname === 'videoFile' ? VIDEO_EXT.includes(ext) : IMAGE_EXT.includes(ext);
      if (!ok) (req as RejectableRequest).rejectedFile = `File type ${ext || '(none)'} is not allowed for ${file.fieldname}`;
      cb(null, ok);
    },
  },
);

@Controller('projects')
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  /** Public: list of work shown on the website */
  @Get()
  findAll() {
    return this.projects.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.projects.findOne(id);
  }

  /** Admin: add a project — send a video link OR upload a video file (multipart/form-data) */
  @Post()
  @UseGuards(AdminGuard)
  @UseInterceptors(uploadInterceptor)
  create(@Body() dto: CreateProjectDto, @UploadedFiles() files: Uploads = {}, @Req() req: RejectableRequest) {
    if (req.rejectedFile) throw new BadRequestException(req.rejectedFile);
    const video = files.videoFile?.[0] ? `/uploads/${files.videoFile[0].filename}` : dto.video?.trim();
    if (!video) throw new BadRequestException('Give a video link or upload a video file');
    const thumb = files.thumbFile?.[0] ? `/uploads/${files.thumbFile[0].filename}` : dto.thumb?.trim() || undefined;
    return this.projects.create({ ...dto, video, thumb });
  }

  @Patch(':id')
  @UseGuards(AdminGuard)
  @UseInterceptors(uploadInterceptor)
  update(
    @Param('id') id: string, @Body() dto: UpdateProjectDto, @UploadedFiles() files: Uploads = {}, @Req() req: RejectableRequest,
  ) {
    if (req.rejectedFile) throw new BadRequestException(req.rejectedFile);
    if (files.videoFile?.[0]) dto.video = `/uploads/${files.videoFile[0].filename}`;
    if (files.thumbFile?.[0]) dto.thumb = `/uploads/${files.thumbFile[0].filename}`;
    return this.projects.update(id, dto);
  }

  @Put('order')
  @UseGuards(AdminGuard)
  reorder(@Body('ids') ids: string[]) {
    if (!Array.isArray(ids)) throw new BadRequestException('ids must be an array');
    return this.projects.reorder(ids);
  }

  @Delete(':id')
  @UseGuards(AdminGuard)
  @HttpCode(204)
  remove(@Param('id') id: string) {
    return this.projects.remove(id);
  }

  /** Admin: check password from the admin page */
  @Post('auth/check')
  @UseGuards(AdminGuard)
  @HttpCode(204)
  check() {}
}
