import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ThrottlerModule, ThrottlerGuard } from "@nestjs/throttler";
import { APP_GUARD } from "@nestjs/core";

import { LanguagesModule } from "./modules/languages/languages.module";
import { TextsModule } from "./modules/texts/texts.module";
import { HealthModule } from "./modules/health/health.module";
import { AuthModule } from "./modules/auth/auth.module";
import { CatalogModule } from "./modules/catalog/catalog.module";

import { envSchema } from "./config/env.validation";

@Module({
  imports: [
    ThrottlerModule.forRoot([
      {
        ttl: Number(process.env.RATE_TTL || 60),
        limit: Number(process.env.RATE_LIMIT || 100),
      },
    ]),

    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ".env",
      validate: (env) => {
        const parsed = envSchema.safeParse(env);
        if (!parsed.success) {
          console.error(parsed.error.format());
          throw new Error("Invalid environment variables");
        }
        return parsed.data;
      },
    }),

    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: "postgres",
        host: process.env.POSTGRES_HOST,
        port: Number(process.env.POSTGRES_PORT),
        username: process.env.POSTGRES_USER,
        password: process.env.POSTGRES_PASSWORD,
        database: process.env.POSTGRES_DB,
        autoLoadEntities: true,
        synchronize: false,
      }),
    }),

    ThrottlerModule.forRoot([
      {
        ttl: Number(process.env.RATE_TTL || 60),
        limit: Number(process.env.RATE_LIMIT || 100),
      },
    ]),

    LanguagesModule,
    TextsModule,
    HealthModule,
    AuthModule,
    CatalogModule,
  ],

  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
