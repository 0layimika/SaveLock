import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import {ValidationPipe} from "@nestjs/common";
import {connectRedis} from "./config/redis.provider";
import * as express from "express";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await connectRedis()
  app.useGlobalPipes(new ValidationPipe());
  app.setGlobalPrefix("api/v1")
  app.enableCors({
    origin: ['http://localhost:8080',"https://kiddo-cash.onrender.com"], // React dev server
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
  })
  app.use(
    express.json({
      verify: (req: any, res, buf) => {
        req.rawBody = buf.toString('utf8');
      },
    }),
  );
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
