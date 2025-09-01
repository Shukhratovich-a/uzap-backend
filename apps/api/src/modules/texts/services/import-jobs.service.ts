import { Injectable } from "@nestjs/common";
import { randomUUID } from "crypto";

export type ImportJobStatus = "queued" | "running" | "completed" | "failed";

export interface ImportJobReport {
  totalRows: number;
  validRows: number;
  skippedEmpty: number;
  createdKeys: number;
  upserts: number;
  applied: boolean;
  errors: Array<{ row: number; key: string; language: string; message: string }>;
}

export interface ImportJob {
  id: string;
  status: ImportJobStatus;
  startedAt: Date;
  finishedAt?: Date | null;
  meta: { filename?: string; format: "csv" | "json"; mode: "dry-run" | "apply" };
  report?: ImportJobReport;
}

@Injectable()
export class ImportJobsService {
  private jobs = new Map<string, ImportJob>();
  private ttlMs = Number(process.env.IMPORT_JOBS_TTL_MS || 1000 * 60 * 30); // default 30 min

  constructor() {
    // simple GC every 10 minutes
    setInterval(() => this.gc(), 10 * 60 * 1000).unref?.();
  }

  start(format: "csv" | "json", mode: "dry-run" | "apply", filename?: string): ImportJob {
    const id = randomUUID();
    const job: ImportJob = {
      id,
      status: "running",
      startedAt: new Date(),
      meta: { filename, format, mode },
    };
    this.jobs.set(id, job);
    return job;
  }

  finish(jobId: string, status: Exclude<ImportJobStatus, "running" | "queued">, report: ImportJobReport) {
    const job = this.jobs.get(jobId);
    if (!job) return;
    job.status = status;
    job.report = report;
    job.finishedAt = new Date();
    this.jobs.set(jobId, job);
  }

  fail(jobId: string, message: string) {
    const job = this.jobs.get(jobId);
    if (!job) return;
    job.status = "failed";
    job.report = job.report ?? {
      totalRows: 0,
      validRows: 0,
      skippedEmpty: 0,
      createdKeys: 0,
      upserts: 0,
      applied: false,
      errors: [],
    };
    job.report.errors.push({ row: -1, key: "", language: "", message });
    job.finishedAt = new Date();
    this.jobs.set(jobId, job);
  }

  get(jobId: string) {
    return this.jobs.get(jobId);
  }

  private gc() {
    const now = Date.now();
    for (const [id, job] of this.jobs.entries()) {
      const t = job.finishedAt?.getTime?.() ?? job.startedAt.getTime();
      if (now - t > this.ttlMs) this.jobs.delete(id);
    }
  }
}
