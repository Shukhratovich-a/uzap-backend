import { Controller, Get, Param, Post, Query, Res, UploadedFile, UseGuards, UseInterceptors } from "@nestjs/common";
import { Response } from "express";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from "@nestjs/swagger";

import { TextsService } from "./texts.service";
import { ExportQueryDto } from "./dto/export-query.dto";
import { ImportQueryDto } from "./dto/import-query.dto";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RolesGuard } from "../../common/auth/roles.guard";
import { Roles } from "../../common/auth/roles.decorator";
import { Role } from "../../common/auth/roles.enum";
import { SkipThrottle } from "@nestjs/throttler";
import { ImportJobsService } from "./services/import-jobs.service";

@ApiTags("texts-bulk")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.admin, Role.editor)
@Controller("texts/bulk")
export class TextsBulkController {
  constructor(
    private readonly service: TextsService,
    private readonly jobs: ImportJobsService // ← inject
  ) {}

  /** GET /texts/bulk/export?format=csv|json&lang=all|en,ru&onlyApproved=true|false */
  @SkipThrottle()
  @Get("export")
  async export(@Query() q: ExportQueryDto, @Res() res: Response) {
    const format = q.format || "csv";
    const onlyApproved = (q.onlyApproved ?? "true") === "true";
    const langParam = q.lang?.trim() || "all";

    if (format === "csv") {
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="translations.csv"`);
      await this.service.exportCsv(res, langParam, onlyApproved);
      return; // important: we streamed to the response
    }

    const payload = await this.service.exportJson(langParam, onlyApproved);
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="translations.json"`);
    res.json(payload);
  }

  /** POST /texts/bulk/import?format=csv|json&mode=dry-run|apply&allowCreateKeys=true|false&skipEmpty=true|false */
  @SkipThrottle()
  @Post("import")
  @ApiConsumes("multipart/form-data")
  @UseInterceptors(FileInterceptor("file"))
  @ApiBody({
    schema: {
      type: "object",
      properties: {
        format: { type: "string", enum: ["csv", "json"] },
        mode: { type: "string", enum: ["dry-run", "apply"] },
        allowCreateKeys: { type: "string", enum: ["true", "false"], default: "false" },
        skipEmpty: { type: "string", enum: ["true", "false"], default: "false" },
        file: { type: "string", format: "binary" },
      },
      required: ["format", "mode", "file"],
    },
  })
  async import(@UploadedFile() file: Express.Multer.File, @Query() q: ImportQueryDto) {
    if (!file?.buffer?.length) throw new Error("No file uploaded or empty file");

    const allowCreateKeys = (q.allowCreateKeys ?? "false") === "true";
    const skipEmpty = (q.skipEmpty ?? "false") === "true";
    const logProgress = (q.logProgress ?? "false") === "true";
    const mode = q.mode;
    const format = q.format;

    // Start job
    const job = this.jobs.start(format, mode, file.originalname);

    try {
      const report =
        format === "csv"
          ? await this.service.importCsv(file.buffer, { mode, allowCreateKeys, skipEmpty, logProgress })
          : await this.service.importJson(file.buffer, { mode, allowCreateKeys, skipEmpty, logProgress });

      this.jobs.finish(job.id, "completed", report);

      // Return job info + handy link to errors CSV if any
      return {
        jobId: job.id,
        status: "completed",
        ...report,
        errorsCsv: report.errors.length ? `/texts/bulk/import/${job.id}/errors.csv` : null,
      };
    } catch (e: any) {
      this.jobs.fail(job.id, e?.message ?? "Import failed");
      return {
        jobId: job.id,
        status: "failed",
        error: e?.message ?? "Import failed",
      };
    }
  }

  // GET /texts/bulk/import/:jobId/status
  @SkipThrottle()
  @Get("import/:jobId/status")
  async importStatus(@Param("jobId") jobId: string) {
    const job = this.jobs.get(jobId);
    if (!job) return { jobId, status: "not_found" };
    const { id, status, startedAt, finishedAt, meta, report } = job;
    return {
      jobId: id,
      status,
      startedAt,
      finishedAt,
      meta,
      summary: report
        ? {
            totalRows: report.totalRows,
            validRows: report.validRows,
            skippedEmpty: report.skippedEmpty,
            createdKeys: report.createdKeys,
            upserts: report.upserts,
            applied: report.applied,
            errorsCount: report.errors.length,
          }
        : null,
    };
  }

  // GET /texts/bulk/import/:jobId/errors.csv
  @SkipThrottle()
  @Get("import/:jobId/errors.csv")
  async importErrorsCsv(@Param("jobId") jobId: string, @Res() res: Response) {
    const job = this.jobs.get(jobId);
    if (!job || !job.report) {
      res.status(404).send("Job not found or no report");
      return;
    }
    const errors = job.report.errors || [];
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="import-errors-${jobId}.csv"`);

    // Stream CSV
    const csv = (await import("fast-csv")).format({ headers: true });
    csv.pipe(res);
    csv.write({ row: "row", key: "key", language: "language", message: "message" }); // headers explicit
    for (const e of errors) {
      csv.write({ row: e.row, key: e.key, language: e.language, message: e.message });
    }
    csv.end();
  }

  @SkipThrottle()
  @Get("export-template")
  async exportTemplate(@Res() res: Response) {
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="translations.template.csv"');
    // Minimal template with headers + an example row
    const csv = ["key,language,value,isApproved", "home.title,en,Welcome,true"].join("\r\n");
    res.end(csv);
  }
}
