import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Enable CORS for frontend
  app.enableCors({
    origin: ['http://localhost:3000', 'http://localhost:3001'],
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true,
  });

  const port = process.env.PORT || 3001;
  await app.listen(port);
  console.log(`🚀 Backend oracle running on http://localhost:${port}`);
  console.log(`📡 API: http://localhost:${port}/api/cars`);
  console.log(`📊 Stats: http://localhost:${port}/api/stats`);
}
bootstrap();
