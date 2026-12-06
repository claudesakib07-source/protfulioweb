import { Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { promises as fs } from 'fs';
import { join } from 'path';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { Project } from './project.entity';

const DATA_FILE = join(process.cwd(), 'data', 'projects.json');
const UPLOAD_DIR = join(process.cwd(), 'uploads');

/** Stores projects in data/projects.json — simple, no database needed. */
@Injectable()
export class ProjectsService implements OnModuleInit {
  private projects: Project[] = [];

  async onModuleInit() {
    try {
      this.projects = JSON.parse(await fs.readFile(DATA_FILE, 'utf8'));
    } catch {
      this.projects = [];
      await this.save();
    }
  }

  findAll(): Project[] {
    return this.projects;
  }

  findOne(id: string): Project {
    const p = this.projects.find((x) => x.id === id);
    if (!p) throw new NotFoundException('Project not found');
    return p;
  }

  async create(dto: CreateProjectDto & { video: string }): Promise<Project> {
    const project: Project = { id: randomUUID(), createdAt: new Date().toISOString(), ...dto };
    this.projects.unshift(project);
    await this.save();
    return project;
  }

  async update(id: string, dto: UpdateProjectDto): Promise<Project> {
    const p = this.findOne(id);
    Object.assign(p, Object.fromEntries(Object.entries(dto).filter(([, v]) => v !== undefined)));
    await this.save();
    return p;
  }

  async remove(id: string): Promise<void> {
    const p = this.findOne(id);
    this.projects = this.projects.filter((x) => x.id !== id);
    await this.save();
    // delete uploaded files that belonged to this project
    for (const url of [p.video, p.thumb]) {
      if (url?.startsWith('/uploads/')) {
        await fs.unlink(join(UPLOAD_DIR, url.replace('/uploads/', ''))).catch(() => undefined);
      }
    }
  }

  async reorder(ids: string[]): Promise<Project[]> {
    const byId = new Map(this.projects.map((p) => [p.id, p]));
    const ordered = ids.map((id) => byId.get(id)).filter((p): p is Project => !!p);
    const rest = this.projects.filter((p) => !ids.includes(p.id));
    this.projects = [...ordered, ...rest];
    await this.save();
    return this.projects;
  }

  private async save() {
    await fs.mkdir(join(process.cwd(), 'data'), { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify(this.projects, null, 2));
  }
}
